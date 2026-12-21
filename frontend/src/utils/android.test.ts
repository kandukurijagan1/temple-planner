import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Capacitor } from '@capacitor/core';
import {
  isLocalhostUrl,
  resolveApiBaseUrl,
  setRuntimeApiOverride,
} from '@/services/apiClient';
import { mergePersistedStateJson } from '@/utils/storage';

describe('Android & Capacitor platform helpers', () => {
  beforeEach(() => {
    setRuntimeApiOverride(null);
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('identifies localhost URLs accurately', () => {
    expect(isLocalhostUrl('http://localhost:8000/api/v1')).toBe(true);
    expect(isLocalhostUrl('http://127.0.0.1:8000/api/v1')).toBe(true);
    expect(isLocalhostUrl('http://172.24.25.27:8000/api/v1')).toBe(false);
    expect(isLocalhostUrl('https://api.example.com/api/v1')).toBe(false);
  });

  it('refuses to default to localhost on native Android', () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    vi.stubEnv('VITE_ANDROID_API_BASE_URL', '');
    vi.stubEnv('VITE_API_BASE_URL', 'http://localhost:8000/api/v1');
    const resolved = resolveApiBaseUrl();
    expect(resolved.url).toBe('');
    expect(resolved.source).toBe('unconfigured_android');
    expect(resolved.errorReason).toMatch(/Backend URL not configured for Android/i);
  });

  it('accepts configured LAN IP on native Android dev mode', () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    vi.stubEnv('VITE_ANDROID_API_BASE_URL', 'http://172.24.25.27:8000/api/v1');
    const resolved = resolveApiBaseUrl();
    expect(resolved.url).toBe('http://172.24.25.27:8000/api/v1');
    expect(resolved.source).toBe('android_env');
    expect(resolved.errorReason).toBeNull();
  });

  it('rejects localhost runtime override on native Android', () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    setRuntimeApiOverride('http://localhost:8000/api/v1');
    const resolved = resolveApiBaseUrl();
    expect(resolved.url).toBe('');
    expect(resolved.errorReason).toMatch(/phone itself/i);
  });

  it('merges legacy localStorage and Preferences safely without duplicates or losing clientId', () => {
    const existingPref = JSON.stringify({
      state: {
        clientId: 'anon-pref-id',
        language: 'ta',
        favouriteIds: ['chidambaram-nataraja'],
        visitedIds: ['vaitheeswaran-koil'],
        activeTripTempleIds: ['chidambaram-nataraja', 'sattanathar-sirkazhi'],
        savedTrips: [{ id: 'trip-1', name: 'Existing Trip' }],
      },
      version: 0,
    });
    const legacyLocal = JSON.stringify({
      state: {
        clientId: 'anon-legacy-id',
        language: 'en',
        favouriteIds: ['chidambaram-nataraja', 'thillai-kali-amman'],
        visitedIds: ['vaitheeswaran-koil'],
        activeTripTempleIds: ['thillai-kali-amman'],
        savedTrips: [
          { id: 'trip-1', name: 'Duplicate Legacy Trip' },
          { id: 'trip-2', name: 'Legacy Unique Trip' },
        ],
      },
      version: 0,
    });

    const mergedRaw = mergePersistedStateJson(existingPref, legacyLocal);
    const merged = JSON.parse(mergedRaw!);
    expect(merged.state.clientId).toBe('anon-pref-id');
    expect(merged.state.language).toBe('ta');
    expect(merged.state.favouriteIds).toEqual(['chidambaram-nataraja', 'thillai-kali-amman']);
    expect(merged.state.visitedIds).toEqual(['vaitheeswaran-koil']);
    expect(merged.state.savedTrips).toHaveLength(2);
    expect(merged.state.savedTrips.map((t: { id: string }) => t.id)).toEqual(['trip-1', 'trip-2']);
  });
});
