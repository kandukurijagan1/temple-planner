import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Navigation, ExternalLink, Info, Trash2, MapPin } from 'lucide-react';
import { useTemples } from '@/features/temples/hooks/useTemples';
import { useAppStore, selectTemplesByIds } from '@/stores/useAppStore';
import { LocationStatusPill } from '@/components/LocationStatusPill';
import {
  buildOsmDirectionsUrl,
  buildGeoUri,
  calculateStraightLineKm,
  formatCoordinates,
} from '@/utils/geo';
import { formatStraightLineDistance } from '@/utils/format';

export function NavigationPage() {
  const { t } = useTranslation();
  const language = useAppStore((s) => s.language);
  const location = useAppStore((s) => s.location);
  const activeTripIds = useAppStore((s) => s.activeTripTempleIds);
  const travelMode = useAppStore((s) => s.preferences.travelMode);
  const removeFromActiveTrip = useAppStore((s) => s.removeFromActiveTrip);

  const { temples } = useTemples();
  const stops = selectTemplesByIds(temples, activeTripIds);
  const nextStop = stops[0] || null;
  const nextStraightKm = nextStop && location ? calculateStraightLineKm(location, nextStop) : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950">
            {t('navigation.title')}
          </h1>
          <p className="mt-1 text-sm text-ink-500 max-w-2xl">{t('navigation.subtitle')}</p>
        </div>
        <LocationStatusPill showManualFallback />
      </header>

      {/* Honest Handoff Notice */}
      <div className="rounded-2xl border border-gold-400/50 bg-gold-100/60 p-4 flex items-start gap-3">
        <Info className="h-5 w-5 shrink-0 text-emerald-900 mt-0.5" aria-hidden="true" />
        <p className="text-xs sm:text-sm text-ink-700 leading-relaxed">
          {t('navigation.handoffDisclaimer')}
        </p>
      </div>

      {!nextStop ? (
        <div className="temple-card-surface p-10 text-center space-y-4">
          <p className="font-display text-2xl font-bold text-emerald-950">
            {t('navigation.noStops')}
          </p>
          <Link
            to="/discover"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-900 px-5 py-2.5 text-sm font-semibold text-ivory-50"
          >
            {t('nav.discover')}
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Primary Next Stop Card */}
          <section className="lg:col-span-7 overflow-hidden rounded-3xl bg-emerald-950 text-ivory-50 shadow-card-hover flex flex-col">
            <div className="relative h-52 sm:h-64">
              <img
                src={nextStop.images[0]?.src}
                alt={nextStop.images[0]?.alt || nextStop.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 emerald-hero-gradient" aria-hidden="true" />
              <div className="absolute bottom-5 left-6 right-6">
                <span className="inline-flex items-center gap-1 rounded-full bg-gold-500 px-2.5 py-0.5 text-[11px] font-bold text-emerald-950">
                  {t('navigation.nextStop')} · Stop 1
                </span>
                <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold">
                  {nextStop.translations[language]?.name || nextStop.name}
                </h2>
                <p className="text-xs text-gold-200 mt-1 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {formatCoordinates(nextStop.latitude, nextStop.longitude)}
                </p>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-emerald-900/80 border border-gold-400/20 p-3.5">
                  <div className="text-[11px] text-gold-200">
                    Straight-line remaining
                  </div>
                  <div className="mt-1 font-display text-2xl font-bold">
                    {nextStraightKm !== null ? formatStraightLineDistance(nextStraightKm) : '—'}
                  </div>
                </div>
                <div className="rounded-2xl bg-emerald-900/80 border border-gold-400/20 p-3.5">
                  <div className="text-[11px] text-gold-200">Road ETA</div>
                  <div className="mt-1 text-xs font-medium text-ivory-200/85">
                    {t('common.roadDistancePending')}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <a
                  href={buildOsmDirectionsUrl(nextStop, location, undefined, travelMode)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-gold-500 px-5 py-3.5 text-sm font-bold text-emerald-950 hover:bg-gold-400 transition-colors shadow-gold"
                >
                  <Navigation className="h-4 w-4" aria-hidden="true" />
                  {t('detail.navigateBtn')}
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={buildGeoUri(nextStop)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-gold-400/40 bg-emerald-900 px-4 py-3.5 text-xs font-semibold text-gold-200 hover:bg-emerald-800 transition-colors"
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  geo: App Link
                </a>
              </div>
            </div>
          </section>

          {/* Upcoming Sequence */}
          <aside className="lg:col-span-5 temple-card-surface p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold text-emerald-950">
                Trip Queue ({stops.length})
              </h2>
              <Link to="/planner" className="text-xs font-semibold text-emerald-800 hover:underline">
                Edit in Planner
              </Link>
            </div>
            <p className="text-xs text-ink-500">{t('navigation.recalculateHint')}</p>

            <ol className="space-y-2.5">
              {stops.map((stop, idx) => (
                <li
                  key={stop.id}
                  className="rounded-xl border border-ivory-200 bg-ivory-100/70 p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-emerald-950 truncate">
                      {idx + 1}. {stop.translations[language]?.name || stop.name}
                    </div>
                    <div className="text-[11px] text-ink-500 truncate">
                      {formatCoordinates(stop.latitude, stop.longitude)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <a
                      href={buildOsmDirectionsUrl(stop, location, undefined, travelMode)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-emerald-900 px-2.5 py-1.5 text-[11px] font-semibold text-ivory-50 hover:bg-emerald-800"
                    >
                      Go
                    </a>
                    <button
                      type="button"
                      onClick={() => removeFromActiveTrip(stop.id)}
                      aria-label={`Remove ${stop.name}`}
                      className="rounded-lg p-1.5 text-temple-vermilion hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      )}
    </div>
  );
}
