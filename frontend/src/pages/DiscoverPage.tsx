import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, SlidersHorizontal, X, Sparkles, ExternalLink, Loader2, MapPin } from 'lucide-react';
import { useTemples } from '@/features/temples/hooks/useTemples';
import { TempleCard } from '@/components/TempleCard';
import { LocationStatusPill } from '@/components/LocationStatusPill';
import { useAppStore } from '@/stores/useAppStore';
import { useDiagnosticsStore } from '@/stores/useDiagnosticsStore';
import { placesApi } from '@/services';
import { ApiError } from '@/services/apiClient';
import { calculateStraightLineKm, CHIDAMBARAM_REFERENCE_POINT } from '@/utils/geo';
import type { DeityTradition, OverpassDiscoveryResponse, TempleFacility } from '@/types/temple';
import { cn } from '@/utils/format';

type SortMode = 'popular' | 'distance' | 'name';

const TRADITION_OPTIONS: Array<{ value: DeityTradition | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'shiva', label: 'Shiva' },
  { value: 'vishnu', label: 'Vishnu' },
  { value: 'shakti', label: 'Shakti' },
  { value: 'ganesha', label: 'Ganesha' },
];

const FACILITY_OPTIONS: Array<{ value: TempleFacility; label: string }> = [
  { value: 'parking', label: 'Parking' },
  { value: 'restrooms', label: 'Restrooms' },
  { value: 'wheelchair_partial', label: 'Partial Wheelchair Access' },
  { value: 'prasad_counter', label: 'Prasad' },
  { value: 'accommodation_nearby', label: 'Stay Nearby' },
];

export function DiscoverPage() {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const language = useAppStore((s) => s.language);
  const location = useAppStore((s) => s.location);
  const { temples, dataSource, isBackendOffline } = useTemples();
  const recordDiagnostic = useDiagnosticsStore((s) => s.record);
  const districts = useMemo(
    () => Array.from(new Set(temples.map((t) => t.district))).sort(),
    [temples]
  );

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [tradition, setTradition] = useState<DeityTradition | 'all'>('all');
  const [district, setDistrict] = useState<string>('all');
  const [maxRadiusKm, setMaxRadiusKm] = useState<number>(60);
  const [selectedFacilities, setSelectedFacilities] = useState<TempleFacility[]>([]);
  const [sortBy, setSortBy] = useState<SortMode>(location ? 'distance' : 'popular');
  const [overpassResponse, setOverpassResponse] = useState<OverpassDiscoveryResponse | null>(null);
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);

  const handleDiscoverOverpassPlaces = async () => {
    setPlacesLoading(true);
    setPlacesError(null);
    try {
      const q = query.trim();
      const center = location || CHIDAMBARAM_REFERENCE_POINT;
      const radiusMeters = Math.min(maxRadiusKm * 1000, 50000);
      const res = q
        ? await placesApi.search(q, center.latitude, center.longitude, radiusMeters)
        : await placesApi.nearby(center.latitude, center.longitude, radiusMeters);
      setOverpassResponse(res);
      recordDiagnostic({
        apiProvider: res.diagnostics?.apiProvider || 'OpenStreetMap Overpass API',
        endpoint: q ? 'GET /api/v1/places/search' : 'GET /api/v1/places/nearby',
        requestStatus: 'success',
        httpStatus: res.diagnostics?.httpStatus || 200,
        apiStatus: `${res.places.length}_OSM_TEMPLES`,
        origin: { latitude: center.latitude, longitude: center.longitude },
        cached: Boolean(res.cached),
      });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.detail || err.message
          : 'Live data unavailable: OpenStreetMap Overpass API unreachable.';
      setOverpassResponse(null);
      setPlacesError(msg);
      recordDiagnostic({
        apiProvider: 'OpenStreetMap Overpass API',
        endpoint: 'GET /api/v1/places',
        requestStatus: 'error',
        httpStatus: err instanceof ApiError ? err.status : 0,
        apiStatus: 'ERROR',
        errorMessage: msg,
      });
    } finally {
      setPlacesLoading(false);
    }
  };

  const toggleFacility = (fac: TempleFacility) => {
    setSelectedFacilities((prev) =>
      prev.includes(fac) ? prev.filter((item) => item !== fac) : [...prev, fac]
    );
  };

  const resetFilters = () => {
    setQuery('');
    setTradition('all');
    setDistrict('all');
    setMaxRadiusKm(60);
    setSelectedFacilities([]);
    setSearchParams({});
  };

  const filteredTemples = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matches = temples.filter((temple) => {
      if (tradition !== 'all' && temple.deityTradition !== tradition) return false;
      if (district !== 'all' && temple.district !== district) return false;
      if (
        selectedFacilities.length > 0 &&
        !selectedFacilities.every((f) => temple.facilities.includes(f))
      ) {
        return false;
      }
      if (location && calculateStraightLineKm(location, temple) > maxRadiusKm) {
        return false;
      }

      if (!q) return true;
      const tr = temple.translations[language] || temple.translations.en;
      const haystack = [
        temple.name,
        tr.name,
        ...temple.alternativeNames,
        temple.deity,
        temple.consort || '',
        temple.district,
        temple.templeType,
        ...temple.tags,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });

    return matches.sort((a, b) => {
      if (sortBy === 'distance' && location) {
        return calculateStraightLineKm(location, a) - calculateStraightLineKm(location, b);
      }
      if (sortBy === 'name') {
        return (a.translations[language]?.name || a.name).localeCompare(
          b.translations[language]?.name || b.name
        );
      }
      return a.popularRank - b.popularRank;
    });
  }, [temples, query, tradition, district, selectedFacilities, location, maxRadiusKm, sortBy, language]);

  const hasActiveFilters =
    Boolean(query.trim()) ||
    tradition !== 'all' ||
    district !== 'all' ||
    selectedFacilities.length > 0 ||
    maxRadiusKm < 60;

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950">
            {t('discover.title')}
          </h1>
          <p className="mt-1 text-sm text-ink-500">{t('discover.subtitle')}</p>
        </div>
        <LocationStatusPill showManualFallback />
      </header>

      {/* Search & Filters Card */}
      <section className="temple-card-surface p-4 sm:p-5 space-y-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('common.search')}
              aria-label={t('common.search')}
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 pl-10 pr-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label={t('discover.allDistricts')}
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none"
            >
              <option value="all">{t('discover.allDistricts')}</option>
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Sort temples"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortMode)}
              className="w-full rounded-xl border border-ivory-300 bg-ivory-50 px-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none"
            >
              <option value="popular">{t('discover.sortPopular')}</option>
              <option value="distance" disabled={!location}>
                {t('discover.sortDistance')}
              </option>
              <option value="name">{t('discover.sortName')}</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-center gap-2">
            <label htmlFor="radius-slider" className="text-[11px] font-semibold text-ink-500 whitespace-nowrap">
              ≤ {maxRadiusKm} km
            </label>
            <input
              id="radius-slider"
              type="range"
              min={5}
              max={60}
              step={5}
              value={maxRadiusKm}
              onChange={(e) => setMaxRadiusKm(Number(e.target.value))}
              disabled={!location}
              className="w-full accent-emerald-800 disabled:opacity-40"
            />
          </div>
        </div>

        {/* Tradition Chips */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-gold-700" aria-hidden="true" />
            {TRADITION_OPTIONS.map((item) => {
              const active = tradition === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setTradition(item.value)}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-semibold transition-all',
                    active
                      ? 'bg-emerald-900 border-emerald-900 text-ivory-50'
                      : 'bg-ivory-50 border-ivory-300 text-ink-700 hover:border-gold-500'
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-temple-vermilion hover:underline"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              {t('common.clearFilters')}
            </button>
          )}
        </div>

        {/* Facility Chips */}
        <div className="flex flex-wrap items-center gap-2 border-t border-ivory-200 pt-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-400 mr-1">
            {t('discover.facilitiesLabel')}:
          </span>
          {FACILITY_OPTIONS.map((fac) => {
            const active = selectedFacilities.includes(fac.value);
            return (
              <button
                key={fac.value}
                type="button"
                aria-pressed={active}
                onClick={() => toggleFacility(fac.value)}
                className={cn(
                  'rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors',
                  active
                    ? 'bg-gold-100 border-gold-500/70 text-gold-700'
                    : 'bg-ivory-50 border-ivory-300 text-ink-500 hover:border-gold-400'
                )}
              >
                {fac.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-500">
        <span className="font-semibold text-emerald-950">
          {t('discover.resultsCount', { count: filteredTemples.length })}
          <span className="ml-2 rounded-full border border-ivory-300 bg-ivory-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
            {dataSource === 'live_api'
              ? 'Curated DB · Live API'
              : isBackendOffline
                ? 'Live data unavailable · Local reference'
                : 'Curated Reference'}
          </span>
        </span>
        {!location && (
          <span>Enable GPS or Chidambaram Center to unlock distance filtering.</span>
        )}
      </div>

      {/* Results Grid */}
      {filteredTemples.length === 0 ? (
        <div className="temple-card-surface p-10 text-center space-y-3">
          <p className="font-display text-2xl font-bold text-emerald-950">
            {t('discover.noResults')}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-4 py-2 text-xs font-semibold text-ivory-50"
          >
            {t('common.clearFilters')}
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTemples.map((temple) => (
            <TempleCard key={temple.id} temple={temple} />
          ))}
        </div>
      )}

      {/* Free OpenStreetMap Overpass API Discovery */}
      <section className="temple-card-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-emerald-950 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-gold-600" aria-hidden="true" />
              Discover More Hindu Temples (OpenStreetMap Overpass API)
            </h2>
            <p className="text-xs text-ink-500 mt-0.5">
              Free live lookup using OpenStreetMap tags (<code>amenity=place_of_worship</code>,{' '}
              <code>religion=hindu</code>), deduplicated against our 9 curated entries.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleDiscoverOverpassPlaces()}
            disabled={placesLoading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-900 px-4 py-2 text-xs font-semibold text-ivory-50 hover:bg-emerald-800 disabled:opacity-50 transition-colors"
          >
            {placesLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-gold-400" />
            ) : (
              <Search className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
            )}
            Search OpenStreetMap
          </button>
        </div>

        {placesError && (
          <p role="alert" className="text-xs text-temple-vermilion">
            {placesError}
          </p>
        )}

        {overpassResponse && (() => {
          const allPlaces = overpassResponse.places;
          const newDiscoveries = allPlaces.filter((p) => !p.matchesCuratedId);
          const matchedCurated = allPlaces.filter((p) => Boolean(p.matchesCuratedId));
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-500">
                <span>
                  Returned {allPlaces.length} OpenStreetMap record{allPlaces.length === 1 ? '' : 's'} ·
                  Cache: <strong>{overpassResponse.cacheStatus}</strong>
                </span>
                <a
                  href="https://www.openstreetmap.org/copyright"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-emerald-800"
                >
                  {overpassResponse.attribution || '© OpenStreetMap contributors'}
                </a>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-gold-700 mb-2">
                  OSM Overpass Discoveries — New ({newDiscoveries.length})
                </h3>
                {newDiscoveries.length === 0 ? (
                  <p className="text-xs text-ink-500">
                    {allPlaces.length === 0
                      ? 'No additional Hindu temples returned by Overpass for this query/radius.'
                      : 'All returned results already match our curated directory.'}
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {newDiscoveries.map((place) => (
                      <div
                        key={place.placeId}
                        className="rounded-xl border border-ivory-300 bg-ivory-100/70 p-3.5 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span className="inline-block rounded-full bg-gold-100 px-2 py-0.5 text-[10px] font-semibold text-gold-700">
                              OSM Overpass Discovery
                            </span>
                            <span className="inline-block rounded-full bg-emerald-50 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-semibold text-emerald-900">
                              {place.classification}
                            </span>
                          </div>
                          <div className="font-display text-lg font-bold text-emerald-950 leading-snug">
                            {place.name}
                          </div>
                          <p className="mt-1 text-[11px] text-ink-600 flex items-start gap-1">
                            <MapPin className="h-3 w-3 shrink-0 mt-0.5 text-gold-700" aria-hidden="true" />
                            <span>{place.address || `${place.latitude.toFixed(4)}, ${place.longitude.toFixed(4)}`}</span>
                          </p>
                          {(place.deity || place.denomination || place.religion) && (
                            <div className="mt-1 text-[11px] text-ink-500">
                              Religion: <strong className="text-ink-700">{place.religion}</strong>
                              {place.denomination ? ` · ${place.denomination}` : ''}
                              {place.deity ? ` · Deity tag: ${place.deity}` : ''}
                            </div>
                          )}
                          {place.openingHoursRaw && (
                            <div className="mt-1 text-[10px] text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-2 py-1">
                              OSM tag opening_hours: {place.openingHoursRaw} (unverified — confirm locally)
                            </div>
                          )}
                        </div>
                        {place.mapsUri && (
                          <a
                            href={place.mapsUri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 hover:underline pt-1"
                          >
                            Open in OpenStreetMap
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {matchedCurated.length > 0 && (
                <div className="border-t border-ivory-200 pt-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800 mb-2">
                    Matched Curated Database Records ({matchedCurated.length} deduplicated)
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {matchedCurated.map((place) => (
                      <Link
                        key={place.placeId}
                        to={place.matchesCuratedSlug ? `/temples/${place.matchesCuratedSlug}` : '/discover'}
                        className="rounded-full border border-emerald-500/30 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-100"
                      >
                        {place.name} → {place.matchesCuratedName}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </section>
    </div>
  );
}
