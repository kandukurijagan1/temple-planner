import { apiRequest, API_BASE_URL } from './apiClient';
import type {
  AIChatMessage,
  DeityTradition,
  RouteCalculationRequest,
  RouteCalculationResponse,
  RouteOptimizationRequest,
  RouteOptimizationResponse,
  SupportedLanguage,
  Temple,
  TempleTimingWindow,
  TravelMode,
  TripDraft,
} from '@/types/temple';

export interface BackendHealth {
  status: 'ok';
  authRequired: boolean;
  database: string;
  templeCount: number;
  tripCount: number;
  integrations: {
    mappingProvider: string;
    routingProvider: string;
    osrmConfigured: boolean;
    osrmPublicDemo: boolean;
    discoveryProvider: string;
    geocodingProvider: string;
    geocodingFree: boolean;
    aiProvider: string;
    geminiModel: string;
    geminiConfigured: boolean;
  };
}

export interface CreateTripPayload {
  clientId: string;
  name: string;
  travelMode: TravelMode;
  departureTime: string;
  maxDistanceKm: number;
  availableHours: number;
  includeBreakMinutes: number;
  totalRoadDistanceKm?: number | null;
  totalTravelMinutes?: number | null;
  stops: Array<{
    templeId: string;
    order: number;
    visitMinutes: number;
    notes?: string;
  }>;
}

export const healthApi = {
  check: () => apiRequest<BackendHealth>('/health', { timeoutMs: 4000 }),
};

export const templeApi = {
  list: (params?: {
    tradition?: DeityTradition;
    district?: string;
    facility?: string;
    sort?: 'popular' | 'name' | 'distance';
    lat?: number;
    lng?: number;
    page?: number;
    limit?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.tradition) query.set('tradition', params.tradition);
    if (params?.district) query.set('district', params.district);
    if (params?.facility) query.set('facility', params.facility);
    if (params?.sort) query.set('sort', params.sort);
    if (params?.lat !== undefined) query.set('lat', String(params.lat));
    if (params?.lng !== undefined) query.set('lng', String(params.lng));
    if (params?.page) query.set('page', String(params.page));
    if (params?.limit) query.set('limit', String(params.limit));
    const qs = query.toString();
    return apiRequest<{
      items: Temple[];
      total: number;
      page: number;
      limit: number;
      dataSource: string;
    }>(`/temples${qs ? `?${qs}` : ''}`, { timeoutMs: 4000 });
  },
  getById: (id: string) => apiRequest<Temple>(`/temples/${encodeURIComponent(id)}`),
  nearby: (lat: number, lng: number, radiusKm = 50) =>
    apiRequest<Temple[]>(`/temples/nearby?lat=${lat}&lng=${lng}&radius_km=${radiusKm}`),
  search: (q: string) => apiRequest<Temple[]>(`/temples/search?q=${encodeURIComponent(q)}`),
  timings: (id: string) =>
    apiRequest<TempleTimingWindow[]>(`/temples/${encodeURIComponent(id)}/timings`),
};

export const routeApi = {
  calculate: (payload: RouteCalculationRequest) =>
    apiRequest<RouteCalculationResponse>('/routes/calculate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  optimize: (payload: RouteOptimizationRequest) =>
    apiRequest<RouteOptimizationResponse>('/routes/optimize', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const aiApi = {
  chat: (payload: {
    message: string;
    language: SupportedLanguage;
    conversationId?: string;
    currentLocation?: { latitude: number; longitude: number } | null;
  }) =>
    apiRequest<AIChatMessage>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  recommendations: (payload: {
    language: SupportedLanguage;
    availableMinutes: number;
    preferredTraditions: DeityTradition[];
    currentLocation?: { latitude: number; longitude: number } | null;
  }) =>
    apiRequest<{ templeIds: string[]; rationale: string }>('/ai/recommendations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

/**
 * Login-free anonymous trip storage backed by PostgreSQL/SQLite via FastAPI.
 */
export const tripsApi = {
  list: (clientId: string) =>
    apiRequest<TripDraft[]>(`/trips?client_id=${encodeURIComponent(clientId)}`, {
      timeoutMs: 4000,
    }),
  getById: (tripId: string) =>
    apiRequest<TripDraft>(`/trips/${encodeURIComponent(tripId)}`, { timeoutMs: 4000 }),
  create: (payload: CreateTripPayload) =>
    apiRequest<TripDraft>('/trips', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  remove: (tripId: string) =>
    apiRequest<{ deleted: boolean; id: string }>(`/trips/${encodeURIComponent(tripId)}`, {
      method: 'DELETE',
    }),
};

export const placesApi = {
  nearby: (lat: number, lng: number, radiusMeters = 25000, maxResults = 18) =>
    apiRequest<import('@/types/temple').OverpassDiscoveryResponse>(
      `/places/nearby?lat=${lat}&lng=${lng}&radius_meters=${radiusMeters}&max_results=${maxResults}`,
      { timeoutMs: 25000 }
    ),
  search: (q: string, lat = 11.4, lng = 79.6939, radiusMeters = 50000) =>
    apiRequest<import('@/types/temple').OverpassDiscoveryResponse>(
      `/places/search?q=${encodeURIComponent(q)}&lat=${lat}&lng=${lng}&radius_meters=${radiusMeters}`,
      { timeoutMs: 25000 }
    ),
};

export const geocodeApi = {
  reverse: (lat: number, lng: number) =>
    apiRequest<{
      formattedAddress: string;
      placeId: string;
      latitude: number;
      longitude: number;
      source: string;
      attribution: string;
      cached: boolean;
      cacheStatus: 'HIT' | 'MISS';
      diagnostics?: {
        apiProvider: string;
        httpStatus: number;
        apiStatus: string;
        cached: boolean;
      };
    }>(`/geocode/reverse?lat=${lat}&lng=${lng}`),
  search: (q: string, limit = 5) =>
    apiRequest<{
      query: string;
      results: Array<{
        formattedAddress: string;
        placeId: string;
        latitude: number;
        longitude: number;
        type?: string;
        source: string;
      }>;
      source: string;
      attribution: string;
      cached: boolean;
      cacheStatus: 'HIT' | 'MISS';
      diagnostics?: {
        apiProvider: string;
        httpStatus: number;
        apiStatus: string;
        cached: boolean;
      };
    }>(`/geocode/search?q=${encodeURIComponent(q)}&limit=${limit}`),
};

export function getEnvIntegrationStatus() {
  return {
    apiBaseUrl: API_BASE_URL,
    authRequired: false,
    mappingProvider: 'openstreetmap_leaflet',
    routingProvider: 'osrm',
    discoveryProvider: 'osm_overpass_api',
    geocodingProvider: 'openstreetmap_nominatim',
    voiceEnabled: import.meta.env.VITE_ENABLE_VOICE !== 'false',
  };
}
