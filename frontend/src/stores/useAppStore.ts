import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Capacitor } from '@capacitor/core';
import type {
  AIChatMessage,
  GeoPoint,
  SupportedLanguage,
  Temple,
  TravelMode,
  TripDraft,
  UserPreferences,
} from '@/types/temple';
import { CHIDAMBARAM_REFERENCE_POINT } from '@/utils/geo';
import { platformStateStorage } from '@/utils/storage';

function generateAnonClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `anon-${crypto.randomUUID()}`;
  }
  return `anon-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

interface AppState {
  clientId: string;
  language: SupportedLanguage;
  hasCompletedOnboarding: boolean;
  showSplash: boolean;
  location: GeoPoint | null;
  favouriteIds: string[];
  visitedIds: string[];
  activeTripTempleIds: string[];
  savedTrips: TripDraft[];
  chatHistory: AIChatMessage[];
  preferences: UserPreferences;

  setLanguage: (lang: SupportedLanguage) => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
  dismissSplash: () => void;
  setLocation: (point: GeoPoint | null) => void;
  useChidambaramReference: () => void;
  toggleFavourite: (templeId: string) => void;
  toggleVisited: (templeId: string) => void;
  addToActiveTrip: (templeId: string) => void;
  removeFromActiveTrip: (templeId: string) => void;
  reorderActiveTrip: (orderedIds: string[]) => void;
  clearActiveTrip: () => void;
  saveLocalTripDraft: (draft: Omit<TripDraft, 'id' | 'createdAt' | 'updatedAt' | 'source'>) => TripDraft;
  deleteSavedTrip: (tripId: string) => void;
  appendChatMessage: (message: AIChatMessage) => void;
  clearChatHistory: () => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  setTravelMode: (mode: TravelMode) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      clientId: generateAnonClientId(),
      language: 'en',
      hasCompletedOnboarding: false,
      showSplash: true,
      location: null,
      favouriteIds: ['chidambaram-nataraja'],
      visitedIds: [],
      activeTripTempleIds: [
        'chidambaram-nataraja',
        'thillai-kali-amman',
        'thiruvetkalam-pasupatheswarar',
      ],
      savedTrips: [],
      chatHistory: [],
      preferences: {
        preferredTraditions: ['shiva', 'shakti', 'vishnu'],
        travelMode: 'DRIVE',
        maxRadiusKm: 50,
        voiceOutputEnabled: true,
        storeLocationHistory: false,
      },

      setLanguage: (language) => set({ language }),
      completeOnboarding: () => set({ hasCompletedOnboarding: true }),
      resetOnboarding: () => set({ hasCompletedOnboarding: false }),
      dismissSplash: () => set({ showSplash: false }),
      setLocation: (location) => set({ location }),
      useChidambaramReference: () => set({ location: { ...CHIDAMBARAM_REFERENCE_POINT } }),

      toggleFavourite: (templeId) =>
        set((state) => {
          const exists = state.favouriteIds.includes(templeId);
          return {
            favouriteIds: exists
              ? state.favouriteIds.filter((id) => id !== templeId)
              : [...state.favouriteIds, templeId],
          };
        }),

      toggleVisited: (templeId) =>
        set((state) => {
          const exists = state.visitedIds.includes(templeId);
          return {
            visitedIds: exists
              ? state.visitedIds.filter((id) => id !== templeId)
              : [...state.visitedIds, templeId],
          };
        }),

      addToActiveTrip: (templeId) =>
        set((state) =>
          state.activeTripTempleIds.includes(templeId)
            ? state
            : { activeTripTempleIds: [...state.activeTripTempleIds, templeId] }
        ),

      removeFromActiveTrip: (templeId) =>
        set((state) => ({
          activeTripTempleIds: state.activeTripTempleIds.filter((id) => id !== templeId),
        })),

      reorderActiveTrip: (orderedIds) => set({ activeTripTempleIds: orderedIds }),
      clearActiveTrip: () => set({ activeTripTempleIds: [] }),

      saveLocalTripDraft: (draft) => {
        const now = new Date().toISOString();
        const saved: TripDraft = {
          ...draft,
          id: `draft-${Date.now()}`,
          createdAt: now,
          updatedAt: now,
          source: 'local_draft',
        };
        set((state) => ({ savedTrips: [saved, ...state.savedTrips] }));
        return saved;
      },

      deleteSavedTrip: (tripId) =>
        set((state) => ({
          savedTrips: state.savedTrips.filter((t) => t.id !== tripId),
        })),

      appendChatMessage: (message) =>
        set((state) => ({
          chatHistory: [...state.chatHistory, message],
        })),

      clearChatHistory: () => set({ chatHistory: [] }),

      updatePreferences: (patch) =>
        set((state) => ({
          preferences: { ...state.preferences, ...patch },
        })),

      setTravelMode: (travelMode) =>
        set((state) => ({
          preferences: { ...state.preferences, travelMode },
        })),
    }),
    {
      name: 'ai-temple-explorer-state-v1',
      storage: createJSONStorage(() =>
        Capacitor.isNativePlatform() ? platformStateStorage : window.localStorage
      ),
      partialize: (state) => ({
        clientId: state.clientId,
        language: state.language,
        hasCompletedOnboarding: state.hasCompletedOnboarding,
        // Never persist GPS coordinates automatically without explicit user history consent
        location: state.location?.source === 'manual' ? state.location : null,
        favouriteIds: state.favouriteIds,
        visitedIds: state.visitedIds,
        activeTripTempleIds: state.activeTripTempleIds,
        savedTrips: state.savedTrips,
        preferences: state.preferences,
      }),
    }
  )
);

export function selectTemplesByIds(temples: Temple[], ids: string[]): Temple[] {
  return ids
    .map((id) => temples.find((t) => t.id === id))
    .filter((t): t is Temple => Boolean(t));
}
