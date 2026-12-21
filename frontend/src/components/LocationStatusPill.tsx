import { useTranslation } from 'react-i18next';
import { LocateFixed, MapPin, Loader2, AlertCircle } from 'lucide-react';
import { useGeolocation } from '@/hooks/useGeolocation';
import { cn } from '@/utils/format';
import { formatCoordinates } from '@/utils/geo';

interface LocationStatusPillProps {
  className?: string;
  showManualFallback?: boolean;
}

export function LocationStatusPill({
  className,
  showManualFallback = false,
}: LocationStatusPillProps) {
  const { t } = useTranslation();
  const {
    location,
    status,
    errorMessage,
    guidanceMessage,
    isWatching,
    detectLocation,
    startWatching,
    stopWatching,
    setManualReference,
  } = useGeolocation();

  const isError =
    status === 'permission_denied' ||
    status === 'position_unavailable' ||
    status === 'timeout' ||
    status === 'unsupported' ||
    status === 'error';

  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <button
        type="button"
        onClick={() => void detectLocation()}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all',
          location && !isError
            ? 'bg-emerald-50 border-emerald-600/30 text-emerald-900 hover:bg-emerald-100'
            : isError
              ? 'bg-red-50 border-red-300 text-red-800 hover:bg-red-100'
              : 'bg-ivory-50 border-ivory-300 text-ink-700 hover:border-gold-500/60'
        )}
      >
        {status === 'requesting' ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-700" aria-hidden="true" />
        ) : isError ? (
          <AlertCircle className="h-3.5 w-3.5 text-red-600" aria-hidden="true" />
        ) : location?.source === 'gps' ? (
          <LocateFixed className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
        ) : (
          <MapPin className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
        )}
        <span className="truncate max-w-[200px]">
          {status === 'requesting'
            ? t('location.requesting')
            : location
              ? location.source === 'gps'
                ? `${t('location.detectedGps')} · ${formatCoordinates(location.latitude, location.longitude)}`
                : location.label || t('location.detectedManual')
              : t('common.detectLocation')}
        </span>
      </button>

      {showManualFallback && !location && (
        <button
          type="button"
          onClick={() =>
            setManualReference({
              latitude: 11.4,
              longitude: 79.6939,
              label: 'Chidambaram Center',
              source: 'manual',
            })
          }
          className="rounded-full border border-gold-400/50 bg-gold-100/80 px-3 py-1.5 text-xs font-semibold text-gold-700 hover:bg-gold-100 transition-colors"
        >
          {t('common.useChidambaram')}
        </button>
      )}

      {location?.source === 'gps' && (
        <button
          type="button"
          onClick={() => void (isWatching ? stopWatching() : startWatching())}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition-colors',
            isWatching
              ? 'border-emerald-600/40 bg-emerald-100 text-emerald-900'
              : 'border-ivory-300 bg-ivory-50 text-ink-700 hover:border-gold-500'
          )}
        >
          {isWatching && (
            <span className="h-2 w-2 rounded-full bg-emerald-600 animate-pulse" aria-hidden="true" />
          )}
          {isWatching ? 'Stop Live GPS' : 'Live GPS'}
        </button>
      )}

      {errorMessage && (
        <span className="text-xs text-temple-vermilion" role="alert">
          {errorMessage}
          {guidanceMessage ? ` — ${guidanceMessage}` : ''}
        </span>
      )}
    </div>
  );
}
