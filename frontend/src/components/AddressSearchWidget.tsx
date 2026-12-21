import { useState, type FormEvent } from 'react';
import { Search, Loader2, MapPin, AlertTriangle } from 'lucide-react';
import { geocodeApi } from '@/services';
import { ApiError } from '@/services/apiClient';
import { useAppStore } from '@/stores/useAppStore';
import { useDiagnosticsStore } from '@/stores/useDiagnosticsStore';
import { formatCoordinates } from '@/utils/geo';

interface GeocodeCandidate {
  formattedAddress: string;
  placeId: string;
  latitude: number;
  longitude: number;
}

/**
 * Explicit submit-only address search & reverse geocoding widget powered by
 * OpenStreetMap Nominatim through our FastAPI backend.
 *
 * - Zero API keys or billing required.
 * - NO keystroke autocomplete (strict compliance with public Nominatim policy).
 * - Displays mandatory OpenStreetMap contributor attribution.
 */
export function AddressSearchWidget() {
  const location = useAppStore((s) => s.location);
  const setLocation = useAppStore((s) => s.setLocation);
  const recordDiagnostic = useDiagnosticsStore((s) => s.record);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodeCandidate[]>([]);
  const [resolvedAddress, setResolvedAddress] = useState<string | null>(null);
  const [attribution, setAttribution] = useState<string>('© OpenStreetMap contributors');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearchSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim();
    if (cleaned.length < 3) {
      setError('Enter at least 3 characters and click Search (no autocomplete).');
      return;
    }

    setLoading(true);
    setError(null);
    setResolvedAddress(null);
    try {
      const resp = await geocodeApi.search(cleaned);
      setResults(resp.results);
      setAttribution(resp.attribution);
      recordDiagnostic({
        apiProvider: resp.diagnostics?.apiProvider || 'OpenStreetMap Nominatim',
        endpoint: 'GET /api/v1/geocode/search',
        requestStatus: 'success',
        httpStatus: resp.diagnostics?.httpStatus || 200,
        apiStatus: resp.cached ? 'CACHE_HIT' : 'OK',
        destination: resp.results[0]
          ? { latitude: resp.results[0].latitude, longitude: resp.results[0].longitude }
          : null,
        cached: Boolean(resp.cached),
      });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.detail || err.message
          : 'Live data unavailable: geocoding service unreachable.';
      setResults([]);
      setError(msg);
      recordDiagnostic({
        apiProvider: 'OpenStreetMap Nominatim',
        endpoint: 'GET /api/v1/geocode/search',
        requestStatus: 'error',
        httpStatus: err instanceof ApiError ? err.status : 0,
        apiStatus: 'ERROR',
        errorMessage: msg,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleReverseCurrent = async () => {
    if (!location) return;
    setLoading(true);
    setError(null);
    setResults([]);
    try {
      const resp = await geocodeApi.reverse(location.latitude, location.longitude);
      setResolvedAddress(resp.formattedAddress);
      setAttribution(resp.attribution);
      setLocation({
        ...location,
        label: resp.formattedAddress.split(',').slice(0, 2).join(',').trim(),
      });
      recordDiagnostic({
        apiProvider: resp.diagnostics?.apiProvider || 'OpenStreetMap Nominatim',
        endpoint: 'GET /api/v1/geocode/reverse',
        requestStatus: 'success',
        httpStatus: resp.diagnostics?.httpStatus || 200,
        apiStatus: resp.cached ? 'CACHE_HIT' : 'OK',
        origin: { latitude: location.latitude, longitude: location.longitude },
        cached: Boolean(resp.cached),
      });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.detail || err.message
          : 'Live data unavailable: reverse geocoding unreachable.';
      setError(msg);
      recordDiagnostic({
        apiProvider: 'OpenStreetMap Nominatim',
        endpoint: 'GET /api/v1/geocode/reverse',
        requestStatus: 'error',
        httpStatus: err instanceof ApiError ? err.status : 0,
        apiStatus: 'ERROR',
        origin: { latitude: location.latitude, longitude: location.longitude },
        errorMessage: msg,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-ivory-300 bg-ivory-100/70 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-gold-700">
          Starting Address Lookup (Free · Submit Only)
        </span>
        {location && (
          <button
            type="button"
            onClick={() => void handleReverseCurrent()}
            disabled={loading}
            className="text-[11px] font-semibold text-emerald-800 hover:underline disabled:opacity-50"
          >
            Resolve active coordinates
          </button>
        )}
      </div>

      <form onSubmit={handleSearchSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Chidambaram Railway Station"
            aria-label="Search starting address"
            autoComplete="off"
            className="w-full rounded-xl border border-ivory-300 bg-white pl-8 pr-3 py-2 text-xs focus:border-gold-500 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1 rounded-xl bg-emerald-900 px-3 py-2 text-xs font-semibold text-ivory-50 hover:bg-emerald-800 disabled:opacity-50"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Search'}
        </button>
      </form>

      {error && (
        <div role="alert" className="flex items-start gap-1.5 text-[11px] text-temple-vermilion">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {resolvedAddress && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-2 text-[11px] text-emerald-950">
          <strong>Resolved address:</strong> {resolvedAddress}
        </div>
      )}

      {results.length > 0 && (
        <ul className="space-y-1.5">
          {results.map((item) => (
            <li key={`${item.placeId}-${item.latitude}`}>
              <button
                type="button"
                onClick={() => {
                  setLocation({
                    latitude: item.latitude,
                    longitude: item.longitude,
                    label: item.formattedAddress.split(',').slice(0, 2).join(',').trim(),
                    source: 'manual',
                  });
                  setResolvedAddress(item.formattedAddress);
                  setResults([]);
                }}
                className="w-full text-left rounded-lg border border-ivory-300 bg-white px-2.5 py-2 hover:border-gold-500 transition-colors"
              >
                <div className="flex items-start gap-1.5 text-[11px] font-medium text-emerald-950">
                  <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-gold-700" aria-hidden="true" />
                  <span>{item.formattedAddress}</span>
                </div>
                <div className="pl-5 text-[10px] text-ink-500">
                  {formatCoordinates(item.latitude, item.longitude)}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="text-[10px] text-ink-500">
        Geocoding by{' '}
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="underline hover:text-emerald-800"
        >
          {attribution}
        </a>{' '}
        (Nominatim, cached, ≤1 req/sec, no autocomplete).
      </div>
    </div>
  );
}
