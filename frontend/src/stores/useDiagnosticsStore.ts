import { create } from 'zustand';

export interface DiagnosticEntry {
  id: string;
  timestamp: string;
  apiProvider: string;
  endpoint: string;
  requestStatus: 'success' | 'error';
  httpStatus: number;
  apiStatus: string;
  origin?: { latitude: number; longitude: number } | null;
  destination?: { latitude: number; longitude: number } | null;
  distanceKm?: number | null;
  durationMinutes?: number | null;
  cached?: boolean | null;
  errorMessage?: string | null;
}

interface DiagnosticsState {
  entries: DiagnosticEntry[];
  record: (entry: Omit<DiagnosticEntry, 'id' | 'timestamp'>) => void;
  clear: () => void;
}

/**
 * Development-only in-memory diagnostics log.
 * Never stores API keys, authorization headers, or sensitive credentials.
 */
export const useDiagnosticsStore = create<DiagnosticsState>()((set) => ({
  entries: [],
  record: (entry) => {
    if (!import.meta.env.DEV) return;
    const item: DiagnosticEntry = {
      ...entry,
      id: `diag-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString(),
    };
    set((state) => ({
      entries: [item, ...state.entries].slice(0, 15),
    }));
  },
  clear: () => set({ entries: [] }),
}));
