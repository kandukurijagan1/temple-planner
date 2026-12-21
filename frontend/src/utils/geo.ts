import type { GeoPoint, Temple, TravelMode } from '@/types/temple';

const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Great-circle (straight-line) distance using Haversine formula.
 * Always labeled "straight-line" — real road distances & ETAs come from OSRM.
 */
export function calculateStraightLineKm(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number }
): number {
  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 10) / 10;
}

export function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

export function mapTravelModeToOsmEngine(mode: TravelMode): string {
  switch (mode) {
    case 'WALK':
      return 'fossgis_osrm_foot';
    case 'TWO_WHEELER':
    case 'DRIVE':
    default:
      return 'fossgis_osrm_car';
  }
}

/**
 * Builds an OpenStreetMap Directions handoff URL using verified coordinates.
 * Zero paid API keys or billing accounts required.
 */
export function buildOsmDirectionsUrl(
  destination: { latitude: number; longitude: number },
  origin?: GeoPoint | null,
  waypoints?: Array<{ latitude: number; longitude: number }>,
  mode: TravelMode = 'DRIVE'
): string {
  const points: Array<{ latitude: number; longitude: number }> = [];
  if (origin) {
    points.push(origin);
  }
  if (waypoints && waypoints.length > 0) {
    points.push(...waypoints);
  }
  points.push(destination);

  if (points.length === 1) {
    return buildOsmPinUrl(destination);
  }

  const routeStr = points.map((p) => `${p.latitude.toFixed(5)},${p.longitude.toFixed(5)}`).join(';');
  const engine = mapTravelModeToOsmEngine(mode);
  return `https://www.openstreetmap.org/directions?engine=${engine}&route=${encodeURIComponent(routeStr)}`;
}

export function buildOsmPinUrl(temple: Pick<Temple, 'latitude' | 'longitude'>): string {
  const lat = temple.latitude.toFixed(5);
  const lng = temple.longitude.toFixed(5);
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
}

export function buildGeoUri(temple: Pick<Temple, 'latitude' | 'longitude' | 'name'>): string {
  return `geo:${temple.latitude.toFixed(5)},${temple.longitude.toFixed(5)}?q=${temple.latitude.toFixed(5)},${temple.longitude.toFixed(5)}(${encodeURIComponent(temple.name)})`;
}

export const CHIDAMBARAM_REFERENCE_POINT: GeoPoint = {
  latitude: 11.4000,
  longitude: 79.6939,
  label: 'Chidambaram Town Center (Reference)',
  source: 'manual',
};
