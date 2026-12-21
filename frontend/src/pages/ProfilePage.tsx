import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Capacitor } from '@capacitor/core';
import {
  Heart,
  CheckCircle2,
  Bookmark,
  Shield,
  Trash2,
  RotateCcw,
  UserCheck,
  Server,
  WifiOff,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CHIDAMBARAM_TEMPLES } from '@/features/temples/data/chidambaramTemples';
import { useAppStore, selectTemplesByIds } from '@/stores/useAppStore';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useBackendHealth } from '@/features/temples/hooks/useTemples';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { tripsApi } from '@/services';
import {
  resolveApiBaseUrl,
  getRuntimeApiOverride,
  setRuntimeApiOverride,
} from '@/services/apiClient';
import { cacheOfflineJson, readOfflineJson } from '@/utils/storage';
import { formatDateShort } from '@/utils/format';
import type { TripDraft } from '@/types/temple';

export function ProfilePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const clientId = useAppStore((s) => s.clientId);
  const language = useAppStore((s) => s.language);
  const favouriteIds = useAppStore((s) => s.favouriteIds);
  const visitedIds = useAppStore((s) => s.visitedIds);
  const savedTrips = useAppStore((s) => s.savedTrips);
  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const deleteSavedTrip = useAppStore((s) => s.deleteSavedTrip);
  const reorderActiveTrip = useAppStore((s) => s.reorderActiveTrip);
  const resetOnboarding = useAppStore((s) => s.resetOnboarding);

  const { isOnline } = useNetworkStatus();
  const isNative = Capacitor.isNativePlatform();
  const resolvedApi = resolveApiBaseUrl();
  const [apiInput, setApiInput] = useState(getRuntimeApiOverride() || resolvedApi.url || '');
  const [apiNotice, setApiNotice] = useState<string | null>(null);

  const { data: health, isError: healthError } = useBackendHealth();
  const { data: backendTrips = [] } = useQuery({
    queryKey: ['trips', clientId],
    queryFn: async () => {
      try {
        const list = await tripsApi.list(clientId);
        void cacheOfflineJson('trips', list);
        return list;
      } catch {
        const cached = await readOfflineJson<TripDraft[]>('trips');
        return cached?.data || [];
      }
    },
    retry: 0,
  });

  const handleSaveApiUrl = () => {
    const trimmed = apiInput.trim();
    if (!trimmed) {
      setRuntimeApiOverride(null);
      setApiNotice('Cleared custom backend URL — reverted to environment default.');
    } else if (!/^https?:\/\//i.test(trimmed)) {
      setApiNotice('Enter a full URL starting with https:// (or http:// in dev debug mode).');
      return;
    } else {
      setRuntimeApiOverride(trimmed);
      setApiNotice('Saved backend URL. Re-checking FastAPI health…');
    }
    void queryClient.invalidateQueries({ queryKey: ['backend-health'] });
    void queryClient.invalidateQueries({ queryKey: ['temples'] });
    void queryClient.invalidateQueries({ queryKey: ['trips', clientId] });
  };

  const allTrips = [...backendTrips, ...savedTrips];
  const handleDeleteTrip = async (tripId: string, source: 'local_draft' | 'backend_saved') => {
    if (source === 'backend_saved') {
      await tripsApi.remove(tripId);
      void queryClient.invalidateQueries({ queryKey: ['trips', clientId] });
      return;
    }
    deleteSavedTrip(tripId);
  };
  const favouriteTemples = selectTemplesByIds(CHIDAMBARAM_TEMPLES, favouriteIds);
  const visitedTemples = selectTemplesByIds(CHIDAMBARAM_TEMPLES, visitedIds);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <header>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950">
          {t('profile.title')}
        </h1>
        <p className="mt-1 text-sm text-ink-500">{t('profile.subtitle')}</p>
      </header>

      {/* Account & Language */}
      <div className="grid gap-5 md:grid-cols-2">
        <section className="temple-card-surface p-5 space-y-3">
          <div className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-gold-700" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold text-emerald-950">
              {t('profile.authStatus')}
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-ink-600">
            No login, registration, or account required. Favourites and preferences stay in local
            browser storage; saved trips sync anonymously to the FastAPI database using your local
            device UUID.
          </p>
          <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-semibold">
            <span className="rounded-full bg-emerald-50 border border-emerald-500/25 px-2.5 py-1 text-emerald-900">
              Platform: {isNative ? 'Android App (Capacitor)' : 'Web Browser'}
            </span>
            {!isOnline && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2.5 py-1 text-amber-950">
                <WifiOff className="h-3 w-3" aria-hidden="true" /> Offline
              </span>
            )}
            <span className="rounded-full bg-emerald-50 border border-emerald-500/25 px-2.5 py-1 text-emerald-900">
              API: {health ? `Connected (${health.database})` : healthError ? 'Offline / Unreachable' : 'Checking…'}
            </span>
            <span className="rounded-full bg-emerald-50 border border-emerald-500/25 px-2.5 py-1 text-emerald-900">
              Gemini AI: {health?.integrations.geminiConfigured ? `Ready (${health.integrations.geminiModel})` : 'Key missing'}
            </span>
            <span className="rounded-full bg-emerald-50 border border-emerald-500/25 px-2.5 py-1 text-emerald-900">
              Maps/Routing: OpenStreetMap + OSRM {health?.integrations.osrmPublicDemo ? '(Demo · Free)' : '(Free)'}
            </span>
            <span className="rounded-full bg-emerald-50 border border-emerald-500/25 px-2.5 py-1 text-emerald-900">
              Geocoding/Places: Nominatim + Overpass (Free)
            </span>
          </div>
        </section>

        <section className="temple-card-surface p-5 space-y-3">
          <h2 className="font-display text-2xl font-bold text-emerald-950">
            {t('profile.languageSetting')}
          </h2>
          <LanguageSwitcher />
          <label className="flex items-center gap-2.5 pt-2 text-xs font-medium text-ink-700 cursor-pointer">
            <input
              type="checkbox"
              checked={preferences.storeLocationHistory}
              onChange={(e) => updatePreferences({ storeLocationHistory: e.target.checked })}
              className="h-4 w-4 accent-emerald-900 rounded"
            />
            {t('profile.storeHistory')}
          </label>
        </section>
      </div>

      {/* Backend Connectivity Configuration (Web & Android) */}
      <section className="temple-card-surface p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Server className="h-5 w-5 text-gold-700" aria-hidden="true" />
          <h2 className="font-display text-2xl font-bold text-emerald-950">
            Backend Server Connection
          </h2>
        </div>
        <p className="text-xs text-ink-600 leading-relaxed">
          {isNative
            ? 'On Android, localhost refers to the phone itself. For Wi-Fi dev testing use your PC LAN IP (e.g. http://172.24.25.27:8000/api/v1). Production release builds require a deployed HTTPS FastAPI backend.'
            : 'Leave blank to use the default environment backend URL, or point to another FastAPI instance.'}
        </p>
        {resolvedApi.errorReason && (
          <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950">
            {resolvedApi.errorReason}
          </p>
        )}
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="url"
            value={apiInput}
            onChange={(e) => setApiInput(e.target.value)}
            placeholder="https://api.example.com/api/v1"
            aria-label="FastAPI backend URL"
            className="flex-1 rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 text-xs font-mono focus:border-gold-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={handleSaveApiUrl}
            className="rounded-xl bg-emerald-900 px-4 py-2 text-xs font-semibold text-ivory-50 hover:bg-emerald-800"
          >
            Save &amp; Test
          </button>
          <button
            type="button"
            onClick={() => {
              setApiInput('');
              setRuntimeApiOverride(null);
              setApiNotice('Reset to environment default URL.');
              void queryClient.invalidateQueries({ queryKey: ['backend-health'] });
            }}
            className="rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 text-xs font-semibold text-ink-700 hover:border-gold-500"
          >
            Reset
          </button>
        </div>
        <div className="text-[11px] text-ink-500">
          Active URL: <code className="text-emerald-900">{resolvedApi.url || '(not configured)'}</code>{' '}
          ({resolvedApi.source})
        </div>
        {apiNotice && <div className="text-[11px] font-semibold text-emerald-800">{apiNotice}</div>}
      </section>

      {/* Saved Temples */}
      <section className="temple-card-surface p-5 space-y-3">
        <h2 className="font-display text-2xl font-bold text-emerald-950 flex items-center gap-2">
          <Heart className="h-5 w-5 text-gold-600" aria-hidden="true" />
          {t('profile.savedTemples')} ({favouriteTemples.length})
        </h2>
        {favouriteTemples.length === 0 ? (
          <p className="text-xs text-ink-500">No saved temples yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {favouriteTemples.map((temple) => (
              <Link
                key={temple.id}
                to={`/temples/${temple.slug}`}
                className="rounded-xl border border-ivory-200 bg-ivory-100/70 p-3 hover:border-gold-500 transition-colors"
              >
                <div className="font-display text-lg font-bold text-emerald-950">
                  {temple.translations[language]?.name || temple.name}
                </div>
                <div className="text-[11px] text-ink-500">{temple.district}</div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Visited Temples */}
      <section className="temple-card-surface p-5 space-y-3">
        <h2 className="font-display text-2xl font-bold text-emerald-950 flex items-center gap-2">
          <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
          {t('profile.visitedTemples')} ({visitedTemples.length})
        </h2>
        {visitedTemples.length === 0 ? (
          <p className="text-xs text-ink-500">
            Mark temples as visited from any temple detail page.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {visitedTemples.map((temple) => (
              <Link
                key={temple.id}
                to={`/temples/${temple.slug}`}
                className="rounded-full bg-emerald-50 border border-emerald-500/30 px-3 py-1 text-xs font-semibold text-emerald-900"
              >
                {temple.translations[language]?.name || temple.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Saved Trip Drafts */}
      <section className="temple-card-surface p-5 space-y-3">
        <h2 className="font-display text-2xl font-bold text-emerald-950 flex items-center gap-2">
          <Bookmark className="h-5 w-5 text-gold-700" aria-hidden="true" />
          {t('profile.savedTrips')} ({allTrips.length})
        </h2>
        {allTrips.length === 0 ? (
          <p className="text-xs text-ink-500">
            Save a multi-stop pilgrimage draft from the Planner screen.
          </p>
        ) : (
          <div className="space-y-2.5">
            {allTrips.map((trip) => (
              <div
                key={trip.id}
                className="rounded-xl border border-ivory-200 bg-ivory-100/70 p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-bold text-emerald-950">{trip.name}</div>
                  <div className="text-[11px] text-ink-500">
                    {trip.stops.length} stops · {trip.travelMode} · {formatDateShort(trip.createdAt)} ·{' '}
                    {trip.source === 'backend_saved' ? 'Database saved' : 'Local draft'}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      reorderActiveTrip(trip.stops.map((s) => s.templeId));
                      navigate('/planner');
                    }}
                    className="rounded-lg bg-emerald-900 px-3 py-1.5 text-xs font-semibold text-ivory-50"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteTrip(trip.id, trip.source)}
                    aria-label={`Delete ${trip.name}`}
                    className="rounded-lg p-1.5 text-temple-vermilion hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Utility Links */}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => {
            resetOnboarding();
            navigate('/onboarding');
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-ivory-300 bg-ivory-50 px-4 py-2.5 text-xs font-semibold text-emerald-950 hover:border-gold-500"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          {t('profile.replayOnboarding')}
        </button>
        <Link
          to="/privacy"
          className="inline-flex items-center gap-2 rounded-xl border border-ivory-300 bg-ivory-50 px-4 py-2.5 text-xs font-semibold text-emerald-950 hover:border-gold-500"
        >
          <Shield className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
          {t('profile.viewPrivacy')}
        </Link>
      </div>
    </div>
  );
}
