export type SupportedLanguage = 'en' | 'ta' | 'te';

export type DeityTradition = 'shiva' | 'vishnu' | 'shakti' | 'ganesha' | 'murugan';

export type VerificationStatus =
  | 'official_verified'
  | 'cross_checked_reference'
  | 'needs_local_confirmation';

export type TempleFacility =
  | 'parking'
  | 'drinking_water'
  | 'restrooms'
  | 'footwear_stand'
  | 'prasad_counter'
  | 'wheelchair_partial'
  | 'accommodation_nearby';

export type TravelMode = 'DRIVE' | 'TWO_WHEELER' | 'WALK';

export interface GeoPoint {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  label?: string;
  source: 'gps' | 'manual';
  timestamp?: number;
}

export interface TempleTranslation {
  name: string;
  shortDescription: string;
  history: string;
  mythology: string;
  architecture: string;
  significance: string;
  address: string;
  timingNote: string;
}

export interface TempleTimingWindow {
  session: 'morning' | 'evening' | 'special';
  opens: string;
  closes: string;
  note?: string;
  verified: boolean;
  sourceName: string;
}

export interface TempleSource {
  label: string;
  url: string;
  checkedAt: string;
}

export interface TempleEvent {
  name: string;
  tamilMonthOrPeriod: string;
  significance: string;
}

export interface TempleImage {
  src: string;
  alt: string;
  isRepresentativeArt: boolean;
  credit: string;
}

export interface Temple {
  id: string;
  slug: string;
  name: string;
  alternativeNames: string[];
  deity: string;
  deityTradition: DeityTradition;
  consort: string | null;
  templeType: string;
  district: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  officialWebsite: string | null;
  verificationStatus: VerificationStatus;
  lastVerifiedAt: string;
  coordinatePrecisionNote: string;
  entryInfo: string;
  suggestedVisitMinutes: number;
  facilities: TempleFacility[];
  timings: TempleTimingWindow[];
  events: TempleEvent[];
  sources: TempleSource[];
  images: TempleImage[];
  tags: string[];
  featured: boolean;
  popularRank: number;
  translations: Record<SupportedLanguage, TempleTranslation>;
}

export interface TripStopDraft {
  templeId: string;
  order: number;
  visitMinutes: number;
  notes?: string;
}

export interface TripDraft {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  travelMode: TravelMode;
  departureTime: string;
  maxDistanceKm: number;
  availableHours: number;
  includeBreakMinutes: number;
  stops: TripStopDraft[];
  source: 'local_draft' | 'backend_saved';
}

export interface RouteCalculationRequest {
  origin: { latitude: number; longitude: number };
  destinations: Array<{ templeId: string; latitude: number; longitude: number }>;
  travelMode: TravelMode;
  departureTime?: string;
}

export interface RouteLeg {
  fromLabel: string;
  toTempleId: string;
  distanceMeters?: number;
  durationSeconds?: number;
  distanceKm: number;
  durationMinutes: number;
}

export interface RouteLegValidation {
  legsSumDistanceKm: number;
  legsSumDurationMinutes: number;
  matchesTotals: boolean;
}

export interface RouteDiagnostics {
  apiProvider: string;
  httpStatus: number;
  apiStatus: string;
  origin: { latitude: number; longitude: number };
  destination: { latitude: number; longitude: number };
  distanceKm: number;
  durationMinutes: number;
  cached: boolean;
  cacheStatus: 'HIT' | 'MISS';
  error: string | null;
  fetchedAt: string;
}

export interface RouteStep {
  legIndex: number;
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
}

export interface RouteAlternative {
  description: string;
  distanceKm: number;
  durationMinutes: number;
}

export interface RouteCalculationResponse {
  provider: 'osrm';
  isPublicDemoServer?: boolean;
  profile?: string;
  totalDistanceMeters?: number;
  totalDurationSeconds?: number;
  totalDistanceKm: number;
  totalDurationMinutes: number;
  coordinates: Array<[number, number]>;
  legs: RouteLeg[];
  steps?: RouteStep[];
  legValidation?: RouteLegValidation;
  skippedCoincidentIds?: string[];
  alternatives?: RouteAlternative[];
  trafficAware: boolean;
  isEstimate?: boolean;
  cached?: boolean;
  cacheStatus?: 'HIT' | 'MISS';
  note?: string | null;
  attribution?: string;
  fetchedAt: string;
  diagnostics?: RouteDiagnostics;
}

export interface RouteOptimizationRequest {
  origin: { latitude: number; longitude: number };
  templeIds: string[];
  travelMode: TravelMode;
  departureTime: string;
  availableMinutes: number;
  breakMinutes: number;
  preferredTraditions?: DeityTradition[];
}

export interface DurationBreakdown {
  routingDrivingMinutes: number;
  templeVisitMinutes: number;
  breakMinutes: number;
  totalTripMinutes: number;
  formula: string;
}

export interface RouteOptimizationResponse {
  orderedTempleIds: string[];
  routedTempleIds?: string[];
  skippedCoincidentIds?: string[];
  totalDistanceKm: number;
  totalTravelMinutes: number;
  totalVisitMinutes: number;
  breakMinutes?: number;
  totalTripMinutes: number;
  durationBreakdown?: DurationBreakdown;
  algorithm: string;
  isPublicDemoServer?: boolean;
  isEstimate?: boolean;
  trafficAware?: boolean;
  cached?: boolean;
  cacheStatus?: 'HIT' | 'MISS';
  coordinates: Array<[number, number]>;
  legs: RouteLeg[];
  steps?: RouteStep[];
  legValidation?: RouteLegValidation;
  routeAlternatives: Array<{
    label: string;
    orderedTempleIds: string[];
    totalDistanceKm: number;
    totalTravelMinutes: number;
  }>;
  attribution?: string;
  warnings: string[];
  diagnostics?: RouteDiagnostics;
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  language: SupportedLanguage;
  timestamp: string;
  recommendedTempleIds?: string[];
  sources?: TempleSource[];
}

export interface OverpassPlaceResult {
  placeId: string;
  osmType: string;
  osmId: number;
  name: string;
  nameTa?: string | null;
  nameTe?: string | null;
  religion: string;
  denomination?: string | null;
  deity?: string | null;
  classification: string;
  address: string;
  latitude: number;
  longitude: number;
  mapsUri?: string | null;
  source: 'osm_overpass_api';
  attribution: string;
  openingHoursRaw?: string | null;
  matchesCuratedId?: string | null;
  matchesCuratedName?: string | null;
  matchesCuratedSlug?: string | null;
  recordType?: 'osm_overpass_discovery' | 'matches_curated_record';
}

export interface OverpassDiscoveryResponse {
  provider: 'osm_overpass_api';
  attribution: string;
  places: OverpassPlaceResult[];
  total: number;
  cached: boolean;
  cacheStatus: 'HIT' | 'MISS';
  fetchedAt: string;
  diagnostics?: {
    apiProvider: string;
    httpStatus: number;
    apiStatus: string;
    cached: boolean;
  };
}

export interface UserPreferences {
  preferredTraditions: DeityTradition[];
  travelMode: TravelMode;
  maxRadiusKm: number;
  voiceOutputEnabled: boolean;
  storeLocationHistory: boolean;
}
