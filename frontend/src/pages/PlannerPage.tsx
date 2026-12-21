import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import {
  Route,
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  ExternalLink,
  Save,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useTemples } from '@/features/temples/hooks/useTemples';
import { useAppStore, selectTemplesByIds } from '@/stores/useAppStore';
import { useDiagnosticsStore } from '@/stores/useDiagnosticsStore';
import { LocationStatusPill } from '@/components/LocationStatusPill';
import { AddressSearchWidget } from '@/components/AddressSearchWidget';
import { routeApi, tripsApi } from '@/services';
import { buildOsmDirectionsUrl, formatCoordinates } from '@/utils/geo';
import { formatDurationMinutes } from '@/utils/format';
import { ApiError } from '@/services/apiClient';
import type { RouteOptimizationResponse, TravelMode } from '@/types/temple';

const plannerSchema = z.object({
  tripName: z.string().min(2, 'Enter a trip name').max(80),
  maxDistanceKm: z.coerce.number().min(5).max(300),
  availableHours: z.coerce.number().min(1).max(24),
  travelMode: z.enum(['DRIVE', 'TWO_WHEELER', 'WALK']),
  departureTime: z.string().min(4),
  breakMinutes: z.coerce.number().min(0).max(240),
});

type PlannerFormValues = z.infer<typeof plannerSchema>;

export function PlannerPage() {
  const { t } = useTranslation();
  const clientId = useAppStore((s) => s.clientId);
  const language = useAppStore((s) => s.language);
  const location = useAppStore((s) => s.location);
  const activeTripIds = useAppStore((s) => s.activeTripTempleIds);
  const addToActiveTrip = useAppStore((s) => s.addToActiveTrip);
  const removeFromActiveTrip = useAppStore((s) => s.removeFromActiveTrip);
  const reorderActiveTrip = useAppStore((s) => s.reorderActiveTrip);
  const saveLocalTripDraft = useAppStore((s) => s.saveLocalTripDraft);
  const recordDiagnostic = useDiagnosticsStore((s) => s.record);

  const { temples } = useTemples();
  const [addSelectId, setAddSelectId] = useState('');
  const [optimizationState, setOptimizationState] = useState<
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'error'; message: string }
    | { status: 'success'; data: RouteOptimizationResponse }
  >({ status: 'idle' });
  const [draftSavedBanner, setDraftSavedBanner] = useState<string | null>(null);

  const selectedTemples = selectTemplesByIds(temples, activeTripIds);
  const availableToAdd = temples.filter((item) => !activeTripIds.includes(item.id));

  const {
    register,
    handleSubmit,
    getValues,
    watch,
    formState: { errors },
  } = useForm<PlannerFormValues>({
    resolver: zodResolver(plannerSchema),
    defaultValues: {
      tripName: 'Chidambaram Pilgrimage Draft',
      maxDistanceKm: 50,
      availableHours: 6,
      travelMode: 'DRIVE',
      departureTime: '06:30',
      breakMinutes: 45,
    },
  });

  const watchedMode = watch('travelMode') as TravelMode;

  const moveStop = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= activeTripIds.length) return;
    const next = [...activeTripIds];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    reorderActiveTrip(next);
  };

  const handleAddStop = () => {
    if (!addSelectId) return;
    addToActiveTrip(addSelectId);
    setAddSelectId('');
  };

  const handleSaveDraft = async () => {
    const vals = getValues();
    if (selectedTemples.length === 0) {
      setDraftSavedBanner('Add at least one temple stop before saving a trip.');
      window.setTimeout(() => setDraftSavedBanner(null), 4000);
      return;
    }
    const baseDraft = {
      name: vals.tripName || 'Chidambaram Draft',
      travelMode: vals.travelMode,
      departureTime: vals.departureTime,
      maxDistanceKm: vals.maxDistanceKm,
      availableHours: vals.availableHours,
      includeBreakMinutes: vals.breakMinutes,
      stops: selectedTemples.map((temple, idx) => ({
        templeId: temple.id,
        order: idx + 1,
        visitMinutes: temple.suggestedVisitMinutes,
      })),
    };

    try {
      await tripsApi.create({
        clientId,
        ...baseDraft,
        totalRoadDistanceKm:
          optimizationState.status === 'success' ? optimizationState.data.totalDistanceKm : null,
        totalTravelMinutes:
          optimizationState.status === 'success' ? optimizationState.data.totalTravelMinutes : null,
      });
      setDraftSavedBanner('Trip saved to database (login-free anonymous UUID).');
    } catch {
      saveLocalTripDraft(baseDraft);
      setDraftSavedBanner(
        'Backend unreachable — saved locally on this device instead (no login required).'
      );
    }
    window.setTimeout(() => setDraftSavedBanner(null), 4500);
  };

  const onOptimizeSubmit = async (values: PlannerFormValues) => {
    if (selectedTemples.length === 0) {
      setOptimizationState({
        status: 'error',
        message: 'Add at least 1 temple before requesting an OSRM route.',
      });
      return;
    }
    if (!location) {
      setOptimizationState({
        status: 'error',
        message:
          'Starting location is missing. Enable GPS or click "Use Chidambaram Center" — the first temple is never substituted as your current location.',
      });
      return;
    }

    const origin = { latitude: location.latitude, longitude: location.longitude };
    setOptimizationState({ status: 'loading' });
    try {
      const result = await routeApi.optimize({
        origin,
        templeIds: activeTripIds,
        travelMode: values.travelMode,
        departureTime: values.departureTime,
        availableMinutes: values.availableHours * 60,
        breakMinutes: values.breakMinutes,
      });
      setOptimizationState({ status: 'success', data: result });
      reorderActiveTrip(result.orderedTempleIds);
      recordDiagnostic({
        apiProvider: result.diagnostics?.apiProvider || 'OSRM (OpenStreetMap)',
        endpoint: 'POST /api/v1/routes/optimize',
        requestStatus: 'success',
        httpStatus: result.diagnostics?.httpStatus || 200,
        apiStatus: result.diagnostics?.apiStatus || (result.cached ? 'CACHE_HIT' : 'OK'),
        origin: result.diagnostics?.origin || origin,
        destination: result.diagnostics?.destination || null,
        distanceKm: result.totalDistanceKm,
        durationMinutes: result.totalTravelMinutes,
        cached: Boolean(result.cached),
      });
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.detail || err.message
          : 'Live data unavailable: unable to reach OSRM route optimization service.';
      setOptimizationState({ status: 'error', message });
      recordDiagnostic({
        apiProvider: 'OSRM (OpenStreetMap)',
        endpoint: 'POST /api/v1/routes/optimize',
        requestStatus: 'error',
        httpStatus: err instanceof ApiError ? err.status : 0,
        apiStatus: 'ERROR',
        origin,
        errorMessage: message,
      });
    }
  };

  const multiStopMapsUrl =
    selectedTemples.length > 0
      ? buildOsmDirectionsUrl(
          selectedTemples[selectedTemples.length - 1],
          location || (selectedTemples.length > 1 ? { ...selectedTemples[0], source: 'manual' } : null),
          selectedTemples.length > 1
            ? selectedTemples.slice(location ? 0 : 1, -1)
            : undefined,
          watchedMode
        )
      : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950">
            {t('planner.title')}
          </h1>
          <p className="mt-1 text-sm text-ink-500 max-w-2xl">{t('planner.subtitle')}</p>
        </div>
        <LocationStatusPill showManualFallback />
      </header>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="temple-card-surface p-4 sm:p-5">
            <AddressSearchWidget />
          </div>
          <form
            onSubmit={handleSubmit(onOptimizeSubmit)}
            className="temple-card-surface p-5 sm:p-6 space-y-4"
          >
          <div>
            <label htmlFor="tripName" className="block text-xs font-bold text-emerald-950 mb-1">
              Trip Draft Name
            </label>
            <input
              id="tripName"
              {...register('tripName')}
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none"
            />
            {errors.tripName && (
              <p className="mt-1 text-xs text-temple-vermilion">{errors.tripName.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="maxDistanceKm" className="block text-xs font-bold text-emerald-950 mb-1">
                {t('planner.maxDistance')}
              </label>
              <input
                id="maxDistanceKm"
                type="number"
                {...register('maxDistanceKm')}
                className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="availableHours" className="block text-xs font-bold text-emerald-950 mb-1">
                {t('planner.availableHours')}
              </label>
              <input
                id="availableHours"
                type="number"
                step="0.5"
                {...register('availableHours')}
                className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="travelMode" className="block text-xs font-bold text-emerald-950 mb-1">
                {t('planner.travelMode')}
              </label>
              <select
                id="travelMode"
                {...register('travelMode')}
                className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none"
              >
                <option value="DRIVE">Car / Driving</option>
                <option value="TWO_WHEELER">Two-Wheeler</option>
                <option value="WALK">Walking</option>
              </select>
            </div>
            <div>
              <label htmlFor="departureTime" className="block text-xs font-bold text-emerald-950 mb-1">
                {t('planner.departureTime')}
              </label>
              <input
                id="departureTime"
                type="time"
                {...register('departureTime')}
                className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="breakMinutes" className="block text-xs font-bold text-emerald-950 mb-1">
              {t('planner.breakMinutes')}
            </label>
            <input
              id="breakMinutes"
              type="number"
              {...register('breakMinutes')}
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="submit"
              disabled={optimizationState.status === 'loading'}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-900 px-4 py-3 text-sm font-semibold text-ivory-50 hover:bg-emerald-800 transition-colors disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-gold-400" aria-hidden="true" />
              {optimizationState.status === 'loading'
                ? 'Optimizing via OSRM Road Matrix…'
                : t('planner.optimizeBtn')}
            </button>
            <button
              type="button"
              onClick={() => void handleSaveDraft()}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-ivory-300 bg-ivory-50 px-4 py-2.5 text-sm font-semibold text-emerald-950 hover:border-gold-500 transition-colors"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {t('planner.saveDraftBtn')}
            </button>
          </div>

          {draftSavedBanner && (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-500/30 px-3 py-2 text-xs font-semibold text-emerald-900">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              {draftSavedBanner}
            </div>
          )}

          {optimizationState.status === 'error' && (
            <div
              role="alert"
              className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 text-xs text-amber-950 space-y-1"
            >
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                {t('planner.backendNoticeTitle')}
              </div>
              <p className="leading-relaxed">{optimizationState.message}</p>
            </div>
          )}
          </form>
        </div>

        <section className="lg:col-span-7 space-y-4">
          {optimizationState.status === 'success' && (
            <div className="rounded-2xl border border-emerald-600/35 bg-emerald-50 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-bold text-emerald-950 flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                  Optimized Road Sequence (OSRM Estimate)
                </h2>
                <span className="rounded-full bg-emerald-900 px-2.5 py-0.5 text-[10px] font-semibold text-gold-200">
                  {optimizationState.data.algorithm}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <div className="rounded-xl bg-white border border-emerald-200 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-ink-500">Road Distance</div>
                  <div className="font-display text-xl font-bold text-emerald-950">
                    {optimizationState.data.totalDistanceKm} km
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-emerald-200 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-ink-500">OSRM Driving</div>
                  <div className="font-display text-xl font-bold text-emerald-950">
                    {formatDurationMinutes(
                      optimizationState.data.durationBreakdown?.routingDrivingMinutes ??
                        optimizationState.data.totalTravelMinutes
                    )}
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-emerald-200 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-ink-500">Visit Est.</div>
                  <div className="font-display text-xl font-bold text-emerald-950">
                    {formatDurationMinutes(optimizationState.data.totalVisitMinutes)}
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-emerald-200 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-ink-500">Break Time</div>
                  <div className="font-display text-xl font-bold text-emerald-950">
                    {formatDurationMinutes(
                      optimizationState.data.breakMinutes ??
                        optimizationState.data.durationBreakdown?.breakMinutes ??
                        0
                    )}
                  </div>
                </div>
                <div className="rounded-xl bg-emerald-900 text-ivory-50 p-3">
                  <div className="text-[10px] uppercase tracking-wider text-gold-200">Total Trip</div>
                  <div className="font-display text-xl font-bold">
                    {formatDurationMinutes(optimizationState.data.totalTripMinutes)}
                  </div>
                </div>
              </div>

              {optimizationState.data.durationBreakdown && (
                <div className="rounded-xl bg-white/90 border border-emerald-200 px-3 py-2 text-[11px] font-medium text-emerald-950">
                  <strong>Calculation:</strong> {optimizationState.data.durationBreakdown.formula}{' '}
                  ({formatDurationMinutes(optimizationState.data.totalTripMinutes)}) · Cache:{' '}
                  <strong>{optimizationState.data.cacheStatus || (optimizationState.data.cached ? 'HIT' : 'MISS')}</strong>
                </div>
              )}

              {optimizationState.data.legs.length > 0 && (
                <div className="space-y-1 text-xs text-ink-700 pt-1">
                  {optimizationState.data.legs.map((leg, i) => {
                    const fromName =
                      leg.fromLabel === 'Origin'
                        ? location?.label || 'Starting Location'
                        : temples.find((item) => item.id === leg.fromLabel)?.name || leg.fromLabel;
                    const toName =
                      temples.find((item) => item.id === leg.toTempleId)?.name || leg.toTempleId;
                    return (
                      <div key={`${leg.toTempleId}-${i}`} className="flex items-center gap-2">
                        <Clock className="h-3 w-3 shrink-0 text-emerald-700" aria-hidden="true" />
                        <span>
                          Leg {i + 1} ({fromName} → {toName}): <strong>{leg.distanceKm} km</strong> ·{' '}
                          {formatDurationMinutes(leg.durationMinutes)}
                        </span>
                      </div>
                    );
                  })}
                  {optimizationState.data.legValidation && (
                    <div className="text-[11px] text-emerald-800 pt-0.5">
                      Legs validation: sum = {optimizationState.data.legValidation.legsSumDistanceKm} km /{' '}
                      {optimizationState.data.legValidation.legsSumDurationMinutes} min (
                      {optimizationState.data.legValidation.matchesTotals
                        ? 'matches OSRM route totals'
                        : 'minor rounding difference'}
                      )
                    </div>
                  )}
                </div>
              )}

              {optimizationState.data.steps && optimizationState.data.steps.length > 0 && (
                <details className="rounded-xl bg-white/85 border border-emerald-200 px-3 py-2 text-xs text-ink-700">
                  <summary className="cursor-pointer font-semibold text-emerald-950">
                    Turn-by-Turn Road Instructions ({optimizationState.data.steps.length} steps)
                  </summary>
                  <ol className="mt-2 max-h-48 overflow-y-auto space-y-1 pl-4 list-decimal text-[11px]">
                    {optimizationState.data.steps.map((step, idx) => (
                      <li key={`${step.legIndex}-${idx}`}>
                        {step.instruction}{' '}
                        <span className="text-ink-500">
                          ({(step.distanceMeters / 1000).toFixed(step.distanceMeters >= 1000 ? 1 : 2)} km)
                        </span>
                      </li>
                    ))}
                  </ol>
                </details>
              )}

              {optimizationState.data.routeAlternatives.length > 0 && (
                <div className="text-[11px] text-emerald-900 bg-white/80 rounded-xl p-2.5 border border-emerald-200">
                  Alternative ({optimizationState.data.routeAlternatives[0].label}):{' '}
                  <strong>{optimizationState.data.routeAlternatives[0].totalDistanceKm} km</strong> ·{' '}
                  {formatDurationMinutes(optimizationState.data.routeAlternatives[0].totalTravelMinutes)}
                </div>
              )}

              <div className="text-[10px] text-emerald-800">
                Routing estimate (no live traffic, not guaranteed travel time)
                {optimizationState.data.isPublicDemoServer ? ' · OSRM public demo server' : ''} ·{' '}
                <a
                  href="https://www.openstreetmap.org/copyright"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-emerald-950"
                >
                  {optimizationState.data.attribution || '© OpenStreetMap contributors'}
                </a>
              </div>

              {optimizationState.data.warnings.map((w) => (
                <p key={w} className="text-[11px] text-amber-900">
                  • {w}
                </p>
              ))}
            </div>
          )}

          <div className="temple-card-surface p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-emerald-950 flex items-center gap-2">
              <Route className="h-5 w-5 text-gold-700" aria-hidden="true" />
              {t('planner.selectedStops')} ({selectedTemples.length})
            </h2>

            {selectedTemples.length === 0 ? (
              <p className="text-sm text-ink-500 py-4">{t('navigation.noStops')}</p>
            ) : (
              <ol className="space-y-2.5">
                {selectedTemples.map((temple, index) => (
                  <li
                    key={temple.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-ivory-200 bg-ivory-100/70 p-3.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-900 text-xs font-bold text-gold-200">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="font-display text-lg font-bold text-emerald-950 truncate">
                          {temple.translations[language]?.name || temple.name}
                        </div>
                        <div className="text-[11px] text-ink-500 truncate">
                          {temple.district} · {formatCoordinates(temple.latitude, temple.longitude)} · ~{temple.suggestedVisitMinutes} min visit est.
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveStop(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${temple.name} up`}
                        className="rounded-lg p-1.5 text-ink-500 hover:bg-ivory-200 disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveStop(index, 1)}
                        disabled={index === selectedTemples.length - 1}
                        aria-label={`Move ${temple.name} down`}
                        className="rounded-lg p-1.5 text-ink-500 hover:bg-ivory-200 disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromActiveTrip(temple.id)}
                        aria-label={`Remove ${temple.name}`}
                        className="rounded-lg p-1.5 text-temple-vermilion hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}

            {availableToAdd.length > 0 && (
              <div className="flex gap-2 pt-2 border-t border-ivory-200">
                <select
                  aria-label={t('planner.addStopPlaceholder')}
                  value={addSelectId}
                  onChange={(e) => setAddSelectId(e.target.value)}
                  className="flex-1 rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2 text-sm focus:border-gold-500 focus:outline-none"
                >
                  <option value="">{t('planner.addStopPlaceholder')}</option>
                  {availableToAdd.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.translations[language]?.name || item.name} ({item.district})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddStop}
                  disabled={!addSelectId}
                  className="inline-flex items-center gap-1 rounded-xl bg-gold-500 px-3.5 py-2 text-xs font-bold text-emerald-950 hover:bg-gold-400 disabled:opacity-40 transition-colors"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add
                </button>
              </div>
            )}

            {multiStopMapsUrl && (
              <div className="pt-2">
                <a
                  href={multiStopMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-emerald-700/35 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900 hover:bg-emerald-100 transition-colors"
                >
                  {t('planner.openMultiStopMaps')}
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-gold-400/40 bg-gold-100/50 p-4 text-xs text-ink-700 leading-relaxed">
            <strong className="text-emerald-950">OSRM Route Optimization:</strong>{' '}
            {t('planner.backendNoticeBody')}
          </div>
        </section>
      </div>
    </div>
  );
}
