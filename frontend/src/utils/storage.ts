import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import type { StateStorage } from 'zustand/middleware';
import type { TripDraft } from '@/types/temple';

const STORE_KEY = 'ai-temple-explorer-state-v1';
const MIGRATION_MARKER_KEY = 'ai-temple-explorer-migrated-v1';
const OFFLINE_TEMPLES_KEY = 'ai-temple-explorer-offline-temples-v1';
const OFFLINE_TRIPS_KEY = 'ai-temple-explorer-offline-trips-v1';

interface PersistedSlice {
  clientId?: string;
  favouriteIds?: string[];
  visitedIds?: string[];
  activeTripTempleIds?: string[];
  savedTrips?: TripDraft[];
  [key: string]: unknown;
}

function dedupeStrings(items: unknown): string[] {
  if (!Array.isArray(items)) return [];
  return Array.from(new Set(items.filter((i): i is string => typeof i === 'string')));
}

function dedupeTrips(a: unknown, b: unknown): TripDraft[] {
  const map = new Map<string, TripDraft>();
  const listA = Array.isArray(a) ? (a as TripDraft[]) : [];
  const listB = Array.isArray(b) ? (b as TripDraft[]) : [];
  for (const trip of [...listA, ...listB]) {
    if (trip && typeof trip.id === 'string' && !map.has(trip.id)) {
      map.set(trip.id, trip);
    }
  }
  return Array.from(map.values());
}

/**
 * Safely merges legacy browser `localStorage` state with Capacitor Preferences
 * without overwriting newer data, losing anonymous `clientId`, or duplicating items.
 */
export function mergePersistedStateJson(
  existingPrefRaw: string | null,
  legacyLocalRaw: string | null
): string | null {
  if (!existingPrefRaw && !legacyLocalRaw) return null;
  if (!legacyLocalRaw) return existingPrefRaw;
  if (!existingPrefRaw) return legacyLocalRaw;

  try {
    const prefParsed = JSON.parse(existingPrefRaw) as { state?: PersistedSlice; version?: number };
    const localParsed = JSON.parse(legacyLocalRaw) as { state?: PersistedSlice; version?: number };
    const pState = prefParsed?.state || {};
    const lState = localParsed?.state || {};

    const merged: PersistedSlice = {
      ...lState,
      ...pState,
      // Always preserve an existing anonymous clientId
      clientId: pState.clientId || lState.clientId,
      favouriteIds: dedupeStrings([...(Array.isArray(pState.favouriteIds) ? pState.favouriteIds : []), ...(Array.isArray(lState.favouriteIds) ? lState.favouriteIds : [])]),
      visitedIds: dedupeStrings([...(Array.isArray(pState.visitedIds) ? pState.visitedIds : []), ...(Array.isArray(lState.visitedIds) ? lState.visitedIds : [])]),
      activeTripTempleIds: dedupeStrings([...(Array.isArray(pState.activeTripTempleIds) ? pState.activeTripTempleIds : []), ...(Array.isArray(lState.activeTripTempleIds) ? lState.activeTripTempleIds : [])]),
      savedTrips: dedupeTrips(pState.savedTrips, lState.savedTrips),
    };

    return JSON.stringify({
      state: merged,
      version: prefParsed?.version ?? localParsed?.version ?? 0,
    });
  } catch {
    return existingPrefRaw || legacyLocalRaw;
  }
}

let migrationPromise: Promise<void> | null = null;

/**
 * Runs one-time idempotent migration from `localStorage` to Capacitor Preferences on native Android.
 */
export async function ensureNativeStorageMigrated(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  if (migrationPromise) return migrationPromise;

  migrationPromise = (async () => {
    try {
      const marker = await Preferences.get({ key: MIGRATION_MARKER_KEY });
      if (marker.value === 'done') return;

      const prefExisting = await Preferences.get({ key: STORE_KEY });
      const localLegacy =
        typeof window !== 'undefined' ? window.localStorage.getItem(STORE_KEY) : null;

      const merged = mergePersistedStateJson(prefExisting.value, localLegacy);
      if (merged) {
        await Preferences.set({ key: STORE_KEY, value: merged });
      }
      await Preferences.set({ key: MIGRATION_MARKER_KEY, value: 'done' });
    } catch {
      // Fall back gracefully without breaking app startup
    }
  })();

  return migrationPromise;
}

/**
 * Platform-aware Zustand storage adapter:
 * - On Web: synchronous `localStorage` (zero regression vs Phases 1–4).
 * - On Native Android: durable `@capacitor/preferences` (survives OS WebView cache eviction).
 */
export const platformStateStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    if (Capacitor.isNativePlatform()) {
      await ensureNativeStorageMigrated();
      try {
        const res = await Preferences.get({ key: name });
        if (res.value !== null) return res.value;
      } catch {
        // Fallback below
      }
    }
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },

  setItem: async (name: string, value: string): Promise<void> => {
    if (Capacitor.isNativePlatform()) {
      try {
        await Preferences.set({ key: name, value });
      } catch {
        // Ignore native write errors
      }
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(name, value);
      } catch {
        // Ignore quota errors
      }
    }
  },

  removeItem: async (name: string): Promise<void> => {
    if (Capacitor.isNativePlatform()) {
      try {
        await Preferences.remove({ key: name });
      } catch {
        // Ignore
      }
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(name);
      } catch {
        // Ignore
      }
    }
  },
};

export async function cacheOfflineJson<T>(key: 'temples' | 'trips', data: T): Promise<void> {
  const storageKey = key === 'temples' ? OFFLINE_TEMPLES_KEY : OFFLINE_TRIPS_KEY;
  try {
    await platformStateStorage.setItem(
      storageKey,
      JSON.stringify({ savedAt: new Date().toISOString(), data })
    );
  } catch {
    // Best-effort offline cache
  }
}

export async function readOfflineJson<T>(
  key: 'temples' | 'trips'
): Promise<{ savedAt: string; data: T } | null> {
  const storageKey = key === 'temples' ? OFFLINE_TEMPLES_KEY : OFFLINE_TRIPS_KEY;
  try {
    const raw = await platformStateStorage.getItem(storageKey);
    if (!raw) return null;
    return JSON.parse(raw) as { savedAt: string; data: T };
  } catch {
    return null;
  }
}
