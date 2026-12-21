import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Map as MapIcon,
  List,
  Navigation,
  Plus,
  Check,
  Search,
  ExternalLink,
  Route,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { useTemples } from '@/features/temples/hooks/useTemples';
import { OsmMapContainer } from '@/features/maps/OsmMapContainer';
import { LocationStatusPill } from '@/components/LocationStatusPill';
import { VerificationBadge } from '@/components/VerificationBadge';
import { useAppStore, selectTemplesByIds } from '@/stores/useAppStore';
import { useDiagnosticsStore } from '@/stores/useDiagnosticsStore';
import { routeApi } from '@/services';
import { ApiError } from '@/services/apiClient';
import {
  buildOsmDirectionsUrl,
  calculateStraightLineKm,
  formatCoordinates,
} from '@/utils/geo';
import { formatDurationMinutes, formatStraightLineDistance, cn } from '@/utils/format';
import type { RouteCalculationResponse } from '@/types/temple';

export function MapPage() {
  const { t } = useTranslation();
  const language = useAppStore((s) => s.language);
  const location = useAppStore((s) => s.location);
  const activeTripIds = useAppStore((s) => s.activeTripTempleIds);
  const travelMode = useAppStore((s) => s.preferences.travelMode);
  const addToActiveTrip = useAppStore((s) => s.addToActiveTrip);
  const removeFromActiveTrip = useAppStore((s) => s.removeFromActiveTrip);
  const recordDiagnostic = useDiagnosticsStore((s) => s.record);

  const { temples } = useTemples();
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('chidambaram-nataraja');
  const [roadRoute, setRoadRoute] = useState<RouteCalculationResponse | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  const filteredTemples = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return temples;
    return temples.filter((item) =>
      `${item.name} ${item.deity} ${item.district}`.toLowerCase().includes(q)
    );
  }, [temples, searchQuery]);

  const selectedTemple =
    filteredTemples.find((item) => item.id === selectedId) || filteredTemples[0] || null;
  const activeTripTemples = selectTemplesByIds(temples, activeTripIds);
  const isInTrip = selectedTemple ? activeTripIds.includes(selectedTemple.id) : false;

  const handleLoadRoadRoute = async () => {
    if (activeTripTemples.length === 0) {
      setRouteError('Add at least one temple to your trip to calculate an OSRM road route.');
      return;
    }
    if (!location) {
      setRouteError(
        'Starting location is missing. Enable GPS or click "Use Chidambaram Center" before calculating an OSRM road route.'
      );
      return;
    }
    setRouteLoading(true);
    setRouteError(null);
    const origin = { latitude: location.latitude, longitude: location.longitude };
    try {
      const res = await routeApi.calculate({
        origin,
        destinations: activeTripTemples.map((item) => ({
          templeId: item.id,
          latitude: item.latitude,
          longitude: item.longitude,
        })),
        travelMode,
      });
      setRoadRoute(res);
      recordDiagnostic({
        apiProvider: res.diagnostics?.apiProvider || 'OSRM (OpenStreetMap)',
        endpoint: 'POST /api/v1/routes/calculate',
        requestStatus: 'success',
        httpStatus: res.diagnostics?.httpStatus || 200,
        apiStatus: res.diagnostics?.apiStatus || (res.cached ? 'CACHE_HIT' : 'OK'),
        origin: res.diagnostics?.origin || origin,
        destination: res.diagnostics?.destination || null,
        distanceKm: res.totalDistanceKm,
        durationMinutes: res.totalDurationMinutes,
        cached: Boolean(res.cached),
      });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.detail || err.message
          : 'Live data unavailable: unable to reach OSRM routing service.';
      setRoadRoute(null);
      setRouteError(msg);
      recordDiagnostic({
        apiProvider: 'OSRM (OpenStreetMap)',
        endpoint: 'POST /api/v1/routes/calculate',
        requestStatus: 'error',
        httpStatus: err instanceof ApiError ? err.status : 0,
        apiStatus: 'ERROR',
        origin,
        errorMessage: msg,
      });
    } finally {
      setRouteLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 space-y-5">
      {/* Header Toolbar */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950">
            {t('map.title')}
          </h1>
          <p className="text-sm text-ink-500 mt-0.5">
            {t('map.subtitle')} · Powered by OpenStreetMap, Leaflet &amp; OSRM (Free).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <LocationStatusPill showManualFallback />

          <button
            type="button"
            onClick={() => void handleLoadRoadRoute()}
            disabled={routeLoading || activeTripTemples.length < 1}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-3.5 py-2 text-xs font-semibold text-ivory-50 hover:bg-emerald-800 disabled:opacity-50 transition-colors"
          >
            {routeLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-gold-400" />
            ) : (
              <Route className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
            )}
            Load OSRM Road Route
          </button>

          <div
            role="group"
            aria-label="Map or list toggle"
            className="inline-flex rounded-xl border border-ivory-300 bg-ivory-50 p-1"
          >
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                viewMode === 'map'
                  ? 'bg-emerald-900 text-ivory-50'
                  : 'text-ink-700 hover:bg-ivory-200/70'
              )}
            >
              <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
              {t('map.mapView')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors',
                viewMode === 'list'
                  ? 'bg-emerald-900 text-ivory-50'
                  : 'text-ink-700 hover:bg-ivory-200/70'
              )}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              {t('map.listView')}
            </button>
          </div>
        </div>
      </header>

      {/* Road Route Summary or Honest Error */}
      {roadRoute && (
        <div className="rounded-2xl border border-emerald-600/30 bg-emerald-50 p-3.5 space-y-1.5 text-xs text-emerald-950">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="font-semibold">
              OSRM Estimate: <strong>{roadRoute.totalDistanceKm} km</strong> ·{' '}
              <strong>{formatDurationMinutes(roadRoute.totalDurationMinutes)}</strong>
              {' '}(no live traffic) · Cache:{' '}
              <strong>{roadRoute.cacheStatus || (roadRoute.cached ? 'HIT' : 'MISS')}</strong>
              {roadRoute.legValidation && (
                <span className="ml-2 text-[11px] font-normal text-emerald-800">
                  (Legs sum: {roadRoute.legValidation.legsSumDistanceKm} km /{' '}
                  {roadRoute.legValidation.matchesTotals ? 'matches total' : 'check rounding'})
                </span>
              )}
            </div>
            {roadRoute.alternatives && roadRoute.alternatives.length > 0 && (
              <span className="text-[11px] text-emerald-800">
                Alt: {roadRoute.alternatives[0].distanceKm} km ·{' '}
                {formatDurationMinutes(roadRoute.alternatives[0].durationMinutes)}
              </span>
            )}
          </div>
          <div className="text-[11px] text-emerald-800">
            Routing estimate (not guaranteed travel time)
            {roadRoute.isPublicDemoServer ? ' · OSRM public demo server' : ''} ·{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-emerald-950"
            >
              {roadRoute.attribution || '© OpenStreetMap contributors'}
            </a>
          </div>
        </div>
      )}

      {routeError && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 flex items-center gap-2 text-xs text-amber-950"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          {routeError}
        </div>
      )}

      {/* Main Split Layout */}
      <div className="grid gap-5 lg:grid-cols-12 items-start">
        <aside
          className={cn(
            'lg:col-span-4 space-y-3',
            viewMode === 'map' ? 'order-2 lg:order-1' : 'lg:col-span-12'
          )}
        >
          <div className="relative">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('common.search')}
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 pl-10 pr-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none"
            />
          </div>

          <div
            className={cn(
              'grid gap-2.5',
              viewMode === 'list'
                ? 'sm:grid-cols-2 lg:grid-cols-3'
                : 'max-h-[430px] overflow-y-auto pr-1'
            )}
          >
            {filteredTemples.map((temple) => {
              const tr = temple.translations[language] || temple.translations.en;
              const isSelected = selectedTemple?.id === temple.id;
              const straightKm = location ? calculateStraightLineKm(location, temple) : null;
              const stopNum = activeTripIds.indexOf(temple.id);

              return (
                <button
                  key={temple.id}
                  type="button"
                  onClick={() => setSelectedId(temple.id)}
                  className={cn(
                    'w-full text-left rounded-2xl border p-3.5 transition-all',
                    isSelected
                      ? 'bg-emerald-900 border-emerald-900 text-ivory-50 shadow-card'
                      : 'bg-ivory-50 border-ivory-300 text-ink-900 hover:border-gold-500/70'
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-display text-lg font-bold leading-snug">
                      {tr.name}
                    </span>
                    {stopNum >= 0 && (
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-500 text-[10px] font-bold text-emerald-950">
                        {stopNum + 1}
                      </span>
                    )}
                  </div>
                  <div
                    className={cn(
                      'mt-1 text-xs',
                      isSelected ? 'text-ivory-200/80' : 'text-ink-500'
                    )}
                  >
                    {temple.district} · {formatCoordinates(temple.latitude, temple.longitude)}
                  </div>
                  {straightKm !== null && (
                    <div
                      className={cn(
                        'mt-1.5 text-[11px] font-semibold',
                        isSelected ? 'text-gold-200' : 'text-emerald-800'
                      )}
                    >
                      {formatStraightLineDistance(straightKm)} · {t('common.straightLine')}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {viewMode === 'map' && (
          <section className="lg:col-span-8 order-1 lg:order-2 space-y-4">
            <div className="min-h-[500px] sm:h-[540px]">
              <OsmMapContainer
                temples={filteredTemples}
                selectedTempleId={selectedTemple?.id || null}
                activeTripIds={activeTripIds}
                userLocation={location}
                routeCoordinates={roadRoute?.coordinates}
                onSelectTemple={setSelectedId}
              />
            </div>

            {selectedTemple && (
              <div className="temple-card-surface p-4 sm:p-5 flex flex-col sm:flex-row gap-4">
                <img
                  src={selectedTemple.images[0]?.src}
                  alt={selectedTemple.images[0]?.alt || selectedTemple.name}
                  className="h-32 w-full sm:w-44 rounded-xl object-cover shrink-0 bg-emerald-950"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <VerificationBadge status={selectedTemple.verificationStatus} />
                      <span className="text-[11px] font-semibold text-ink-500">
                        {formatCoordinates(selectedTemple.latitude, selectedTemple.longitude)}
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-display text-2xl font-bold text-emerald-950">
                      {selectedTemple.translations[language]?.name || selectedTemple.name}
                    </h2>
                    <p className="text-xs text-ink-500 mt-0.5">{selectedTemple.deity}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/temples/${selectedTemple.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-3.5 py-2 text-xs font-semibold text-ivory-50 hover:bg-emerald-800 transition-colors"
                    >
                      {t('common.viewDetails')}
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        isInTrip
                          ? removeFromActiveTrip(selectedTemple.id)
                          : addToActiveTrip(selectedTemple.id)
                      }
                      className={cn(
                        'inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                        isInTrip
                          ? 'bg-gold-100 border-gold-500/60 text-gold-700'
                          : 'bg-ivory-50 border-ivory-300 text-emerald-900'
                      )}
                    >
                      {isInTrip ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                      {isInTrip ? t('common.inTrip') : t('common.addToTrip')}
                    </button>
                    <a
                      href={buildOsmDirectionsUrl(selectedTemple, location, undefined, travelMode)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700/30 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors"
                    >
                      <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                      {t('common.openInOsm')}
                      <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
