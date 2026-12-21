import { describe, it, expect, beforeEach } from 'vitest';
import {
  calculateStraightLineKm,
  formatCoordinates,
  buildOsmDirectionsUrl,
  buildOsmPinUrl,
  buildGeoUri,
  CHIDAMBARAM_REFERENCE_POINT,
} from '@/utils/geo';
import { CHIDAMBARAM_TEMPLES } from '@/features/temples/data/chidambaramTemples';
import { useAppStore } from '@/stores/useAppStore';

describe('Geo utilities & verified temple dataset', () => {
  beforeEach(() => {
    useAppStore.setState({ location: null });
  });

  it('contains all 9 required Chidambaram-region temples with valid coordinates', () => {
    expect(CHIDAMBARAM_TEMPLES).toHaveLength(9);
    for (const temple of CHIDAMBARAM_TEMPLES) {
      expect(temple.latitude).toBeGreaterThan(10.5);
      expect(temple.latitude).toBeLessThan(12.0);
      expect(temple.longitude).toBeGreaterThan(79.0);
      expect(temple.longitude).toBeLessThan(80.2);
      expect(temple.sources.length).toBeGreaterThan(0);
    }
  });

  it('computes Haversine straight-line distance accurately', () => {
    const vaitheeswaran = CHIDAMBARAM_TEMPLES.find((t) => t.id === 'vaitheeswaran-koil')!;
    const km = calculateStraightLineKm(CHIDAMBARAM_REFERENCE_POINT, vaitheeswaran);
    expect(km).toBeGreaterThan(20);
    expect(km).toBeLessThan(26);
  });

  it('formats latitude/longitude cleanly', () => {
    expect(formatCoordinates(11.4, 79.6939)).toBe('11.4000° N, 79.6939° E');
  });

  it('builds a valid OpenStreetMap multi-stop directions URL', () => {
    const url = buildOsmDirectionsUrl(
      { latitude: 11.195, longitude: 79.7142 },
      CHIDAMBARAM_REFERENCE_POINT,
      [{ latitude: 11.238, longitude: 79.7392 }],
      'DRIVE'
    );
    expect(url).toContain('https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=');
    expect(decodeURIComponent(url)).toContain('11.40000,79.69390;11.23800,79.73920;11.19500,79.71420');
  });

  it('builds an OpenStreetMap pin URL and walking engine URL', () => {
    const pin = buildOsmPinUrl(CHIDAMBARAM_TEMPLES[0]);
    expect(pin).toBe('https://www.openstreetmap.org/?mlat=11.40000&mlon=79.69390#map=16/11.40000/79.69390');
    const walkUrl = buildOsmDirectionsUrl(
      { latitude: 11.41, longitude: 79.7 },
      CHIDAMBARAM_REFERENCE_POINT,
      undefined,
      'WALK'
    );
    expect(walkUrl).toContain('engine=fossgis_osrm_foot');
  });

  it('builds a standards-compliant geo: URI', () => {
    expect(buildGeoUri(CHIDAMBARAM_TEMPLES[0]).startsWith('geo:11.40000,79.69390')).toBe(true);
  });
});
