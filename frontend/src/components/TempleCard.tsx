import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Heart, MapPin, Plus, Check, Compass, Clock } from 'lucide-react';
import type { Temple } from '@/types/temple';
import { useAppStore } from '@/stores/useAppStore';
import { calculateStraightLineKm } from '@/utils/geo';
import { formatStraightLineDistance, cn } from '@/utils/format';
import { VerificationBadge } from './VerificationBadge';

interface TempleCardProps {
  temple: Temple;
  compact?: boolean;
  className?: string;
}

export function TempleCard({ temple, compact = false, className }: TempleCardProps) {
  const { t } = useTranslation();
  const language = useAppStore((s) => s.language);
  const location = useAppStore((s) => s.location);
  const favouriteIds = useAppStore((s) => s.favouriteIds);
  const activeTripIds = useAppStore((s) => s.activeTripTempleIds);
  const toggleFavourite = useAppStore((s) => s.toggleFavourite);
  const addToActiveTrip = useAppStore((s) => s.addToActiveTrip);
  const removeFromActiveTrip = useAppStore((s) => s.removeFromActiveTrip);

  const tr = temple.translations[language] || temple.translations.en;
  const isFav = favouriteIds.includes(temple.id);
  const isInTrip = activeTripIds.includes(temple.id);
  const straightLineKm = location ? calculateStraightLineKm(location, temple) : null;
  const primaryImage = temple.images[0];
  const morning = temple.timings.find((w) => w.session === 'morning');
  const evening = temple.timings.find((w) => w.session === 'evening');

  return (
    <article
      className={cn(
        'temple-card-surface group overflow-hidden flex flex-col',
        className
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-emerald-950">
        {primaryImage && (
          <img
            src={primaryImage.src}
            alt={primaryImage.alt}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-emerald-950/75 via-emerald-950/15 to-transparent"
          aria-hidden="true"
        />

        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <VerificationBadge status={temple.verificationStatus} />
          <button
            type="button"
            onClick={() => toggleFavourite(temple.id)}
            aria-label={isFav ? t('common.saved') : t('common.saveFavourite')}
            aria-pressed={isFav}
            className={cn(
              'flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm transition-all',
              isFav
                ? 'bg-gold-500 border-gold-400 text-emerald-950'
                : 'bg-emerald-950/50 border-ivory-50/30 text-ivory-50 hover:bg-emerald-900/80'
            )}
          >
            <Heart className={cn('h-4 w-4', isFav && 'fill-current')} />
          </button>
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 text-ivory-50">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/70 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-medium border border-gold-400/30">
            <MapPin className="h-3 w-3 text-gold-400" aria-hidden="true" />
            {temple.district}
          </span>
          {straightLineKm !== null && (
            <span className="rounded-full bg-emerald-950/80 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-semibold text-gold-200 border border-gold-400/30">
              {formatStraightLineDistance(straightLineKm)} · {t('common.straightLine')}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-700 capitalize">
            {temple.deityTradition}
          </span>
          {primaryImage?.isRepresentativeArt && (
            <span className="text-[10px] text-ink-400 italic">
              {t('common.representativeArt')}
            </span>
          )}
        </div>

        <Link to={`/temples/${temple.slug}`} className="mt-1 block group/title">
          <h3 className="font-display text-xl font-bold leading-snug text-emerald-950 group-hover/title:text-emerald-700 transition-colors">
            {tr.name}
          </h3>
        </Link>

        <p className="mt-1 text-xs font-medium text-ink-500">{temple.deity}</p>

        {!compact && (
          <p className="mt-2.5 text-sm leading-relaxed text-ink-700 line-clamp-2">
            {tr.shortDescription}
          </p>
        )}

        {!compact && (
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-ink-500">
            <Clock className="h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden="true" />
            {morning || evening ? (
              <span className="truncate">
                {morning ? `${morning.opens}–${morning.closes}` : ''}
                {morning && evening ? ' · ' : ''}
                {evening ? `${evening.opens}–${evening.closes}` : ''}{' '}
                <span className="text-amber-800 font-medium">
                  ({morning?.verified && evening?.verified ? 'verified' : 'unverified ref.'})
                </span>
              </span>
            ) : (
              <span className="text-amber-800 font-medium">Timings unknown — confirm locally</span>
            )}
          </div>
        )}

        <div className="mt-auto pt-4 flex items-center gap-2 border-t border-ivory-200/90 mt-4">
          <Link
            to={`/temples/${temple.slug}`}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-900 px-3 py-2 text-xs font-semibold text-ivory-50 hover:bg-emerald-800 transition-colors"
          >
            <Compass className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
            {t('common.viewDetails')}
          </Link>
          <button
            type="button"
            onClick={() =>
              isInTrip ? removeFromActiveTrip(temple.id) : addToActiveTrip(temple.id)
            }
            className={cn(
              'inline-flex items-center justify-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
              isInTrip
                ? 'border-gold-500/60 bg-gold-100 text-gold-700 hover:bg-gold-200/60'
                : 'border-ivory-300 bg-ivory-50 text-emerald-900 hover:border-emerald-700/50'
            )}
          >
            {isInTrip ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {isInTrip ? t('common.inTrip') : t('common.addToTrip')}
          </button>
        </div>
      </div>
    </article>
  );
}
