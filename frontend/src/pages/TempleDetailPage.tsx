import { Link, useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Heart,
  Plus,
  Check,
  Navigation,
  ExternalLink,
  Clock,
  MapPin,
  ShieldCheck,
  Calendar,
  Landmark,
  BookOpen,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useTemples } from '@/features/temples/hooks/useTemples';
import { VerificationBadge } from '@/components/VerificationBadge';
import { useAppStore } from '@/stores/useAppStore';
import {
  buildOsmDirectionsUrl,
  calculateStraightLineKm,
  formatCoordinates,
} from '@/utils/geo';
import { formatDateShort, formatStraightLineDistance, cn } from '@/utils/format';

export function TempleDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const language = useAppStore((s) => s.language);
  const location = useAppStore((s) => s.location);
  const favouriteIds = useAppStore((s) => s.favouriteIds);
  const visitedIds = useAppStore((s) => s.visitedIds);
  const activeTripIds = useAppStore((s) => s.activeTripTempleIds);
  const toggleFavourite = useAppStore((s) => s.toggleFavourite);
  const toggleVisited = useAppStore((s) => s.toggleVisited);
  const addToActiveTrip = useAppStore((s) => s.addToActiveTrip);
  const removeFromActiveTrip = useAppStore((s) => s.removeFromActiveTrip);

  const { temples } = useTemples();
  const temple = temples.find((item) => item.slug === slug);

  if (!temple) {
    return (
      <div className="temple-card-surface p-10 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-emerald-950">Temple not found</h1>
        <Link
          to="/discover"
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-4 py-2 text-sm font-semibold text-ivory-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t('nav.discover')}
        </Link>
      </div>
    );
  }

  const tr = temple.translations[language] || temple.translations.en;
  const isFav = favouriteIds.includes(temple.id);
  const isVisited = visitedIds.includes(temple.id);
  const isInTrip = activeTripIds.includes(temple.id);
  const straightLineKm = location ? calculateStraightLineKm(location, temple) : null;
  const heroImg = temple.images[0];

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-900 hover:text-gold-700 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('common.back')}
      </button>

      {/* Hero Photo Card */}
      <section className="relative overflow-hidden rounded-3xl bg-emerald-950 text-ivory-50 shadow-card-hover">
        {heroImg && (
          <img
            src={heroImg.src}
            alt={heroImg.alt}
            className="h-[290px] sm:h-[380px] w-full object-cover"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-emerald-950 via-emerald-950/45 to-emerald-950/10"
          aria-hidden="true"
        />
        <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <VerificationBadge status={temple.verificationStatus} />
            {heroImg?.isRepresentativeArt && (
              <span className="rounded-full bg-emerald-950/70 border border-ivory-100/25 px-2.5 py-0.5 text-[10px] font-medium text-ivory-200">
                {t('common.representativeArt')}
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight text-ivory-50">
            {tr.name}
          </h1>
          <p className="text-xs sm:text-sm text-gold-200/95">
            {temple.alternativeNames.join(' · ')}
          </p>
        </div>
      </section>

      {/* Primary Actions Bar */}
      <section className="flex flex-wrap items-center gap-2.5">
        <a
          href={buildOsmDirectionsUrl(temple, location)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-2xl bg-emerald-900 px-5 py-3 text-sm font-semibold text-ivory-50 hover:bg-emerald-800 transition-colors shadow-sm"
        >
          <Navigation className="h-4 w-4 text-gold-400" aria-hidden="true" />
          {t('detail.navigateBtn')}
          <ExternalLink className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
        </a>

        <button
          type="button"
          onClick={() =>
            isInTrip ? removeFromActiveTrip(temple.id) : addToActiveTrip(temple.id)
          }
          className={cn(
            'inline-flex items-center gap-1.5 rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors',
            isInTrip
              ? 'border-gold-500/70 bg-gold-100 text-gold-700'
              : 'border-ivory-300 bg-ivory-50 text-emerald-950 hover:border-emerald-700/40'
          )}
        >
          {isInTrip ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {isInTrip ? t('common.inTrip') : t('common.addToTrip')}
        </button>

        <button
          type="button"
          onClick={() => toggleFavourite(temple.id)}
          aria-pressed={isFav}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors',
            isFav
              ? 'border-gold-500 bg-gold-500 text-emerald-950'
              : 'border-ivory-300 bg-ivory-50 text-ink-700 hover:border-gold-500'
          )}
        >
          <Heart className={cn('h-4 w-4', isFav && 'fill-current')} />
          {isFav ? t('common.saved') : t('common.saveFavourite')}
        </button>

        <button
          type="button"
          onClick={() => toggleVisited(temple.id)}
          aria-pressed={isVisited}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-2xl border px-4 py-3 text-sm font-semibold transition-colors',
            isVisited
              ? 'border-emerald-600/40 bg-emerald-100 text-emerald-900'
              : 'border-ivory-300 bg-ivory-50 text-ink-700 hover:border-emerald-600/40'
          )}
        >
          <CheckCircle2 className="h-4 w-4" />
          {isVisited ? t('common.visited') : t('common.markVisited')}
        </button>
      </section>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Narrative Column */}
        <div className="lg:col-span-8 space-y-5">
          <div className="temple-card-surface p-5 sm:p-6 grid gap-4 sm:grid-cols-2">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
                {t('detail.deity')}
              </div>
              <div className="mt-1 text-sm font-bold text-emerald-950">{temple.deity}</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
                {t('detail.consort')}
              </div>
              <div className="mt-1 text-sm font-bold text-emerald-950">
                {temple.consort || '—'}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
                {t('detail.templeType')}
              </div>
              <div className="mt-1 text-sm font-medium text-ink-700">{temple.templeType}</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-gold-700">
                {t('detail.address')}
              </div>
              <div className="mt-1 text-sm text-ink-700">{tr.address}</div>
            </div>
          </div>

          {[
            { title: t('detail.history'), body: tr.history, Icon: BookOpen },
            { title: t('detail.mythology'), body: tr.mythology, Icon: Sparkles },
            { title: t('detail.architecture'), body: tr.architecture, Icon: Landmark },
            { title: t('detail.significance'), body: tr.significance, Icon: ShieldCheck },
          ].map(({ title, body, Icon }) => (
            <section key={title} className="temple-card-surface p-5 sm:p-6">
              <div className="flex items-center gap-2 mb-2.5">
                <Icon className="h-4 w-4 text-gold-700" aria-hidden="true" />
                <h2 className="font-display text-2xl font-bold text-emerald-950">{title}</h2>
              </div>
              <p className="text-sm leading-relaxed text-ink-700">{body}</p>
            </section>
          ))}

          {/* Events & Festivals */}
          <section className="temple-card-surface p-5 sm:p-6">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="h-4 w-4 text-gold-700" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold text-emerald-950">
                {t('detail.events')}
              </h2>
            </div>
            <div className="space-y-3">
              {temple.events.map((event) => (
                <div
                  key={event.name}
                  className="rounded-xl border border-ivory-200 bg-ivory-100/70 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-emerald-950">{event.name}</span>
                    <span className="rounded-full bg-gold-100 px-2.5 py-0.5 text-[11px] font-semibold text-gold-700">
                      {event.tamilMonthOrPeriod}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-600">{event.significance}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Side Metadata Column */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Coordinates & Distance */}
          <section className="temple-card-surface p-5 space-y-3">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-gold-700" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-emerald-950">
                {t('detail.distanceTitle')}
              </h2>
            </div>

            <div className="rounded-xl bg-emerald-950 text-ivory-50 p-3.5">
              <div className="text-[11px] uppercase tracking-wider text-gold-200">
                {t('common.coordinates')}
              </div>
              <div className="mt-1 font-mono text-sm font-semibold">
                {formatCoordinates(temple.latitude, temple.longitude)}
              </div>
              <div className="mt-1 text-[11px] text-ivory-200/75">
                {temple.coordinatePrecisionNote}
              </div>
            </div>

            <div className="rounded-xl bg-gold-100/60 border border-gold-400/40 p-3.5">
              <div className="text-xs font-semibold text-emerald-950">
                {straightLineKm !== null
                  ? `${formatStraightLineDistance(straightLineKm)} (${t('common.straightLine')})`
                  : 'Enable GPS to compute distance'}
              </div>
              <p className="mt-1 text-[11px] text-ink-600 leading-relaxed">
                {t('detail.straightLineExplain')}
              </p>
            </div>
          </section>

          {/* Reference Timings */}
          <section className="temple-card-surface p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-gold-700" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-emerald-950">
                {t('detail.timings')}
              </h2>
            </div>
            <div className="space-y-2">
              {temple.timings.map((slot, idx) => (
                <div
                  key={`${slot.session}-${idx}`}
                  className="rounded-xl border border-ivory-200 bg-ivory-50 p-3"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-emerald-950 capitalize">
                    <span>{slot.session}</span>
                    <span>
                      {slot.opens} – {slot.closes}
                    </span>
                  </div>
                  {slot.note && <p className="mt-1 text-[11px] text-ink-500">{slot.note}</p>}
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[10px]">
                    <span className="font-medium text-ink-500">{slot.sourceName}</span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 font-semibold',
                        slot.verified
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-amber-100 text-amber-900'
                      )}
                    >
                      {slot.verified ? 'Verified' : 'Unverified — confirm locally'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
              {tr.timingNote}
            </p>
          </section>

          {/* Entry & Facilities */}
          <section className="temple-card-surface p-5 space-y-3">
            <h2 className="font-display text-xl font-bold text-emerald-950">
              {t('detail.entry')}
            </h2>
            <p className="text-xs text-ink-700 leading-relaxed">{temple.entryInfo}</p>
            <div className="pt-2 border-t border-ivory-200">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gold-700 mb-2">
                {t('detail.facilities')}
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {temple.facilities.map((fac) => (
                  <span
                    key={fac}
                    className="rounded-lg bg-emerald-50 border border-emerald-600/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-900 capitalize"
                  >
                    {fac.replace(/_/g, ' ')}
                  </span>
                ))}
              </div>
            </div>
          </section>

          {/* Verification Sources */}
          <section className="temple-card-surface p-5 space-y-2.5">
            <h2 className="font-display text-xl font-bold text-emerald-950">
              {t('detail.verification')}
            </h2>
            <div className="text-[11px] text-ink-500">
              Last checked: <strong className="text-ink-700">{formatDateShort(temple.lastVerifiedAt)}</strong>
            </div>
            <ul className="space-y-1.5">
              {temple.sources.map((src) => (
                <li key={src.url}>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:underline"
                  >
                    {src.label}
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
