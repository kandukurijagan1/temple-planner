import { useState } from 'react';
import { Bug, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { useDiagnosticsStore } from '@/stores/useDiagnosticsStore';
import { cn } from '@/utils/format';

/**
 * Development-only debugging & API diagnostics drawer.
 * Hidden automatically in production builds (`import.meta.env.DEV` guard).
 * Never displays API keys or sensitive credentials.
 */
export function DevDiagnosticsPanel() {
  const [open, setOpen] = useState(false);
  const entries = useDiagnosticsStore((s) => s.entries);
  const clear = useDiagnosticsStore((s) => s.clear);

  if (!import.meta.env.DEV) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-4 right-4 z-40 max-w-[92vw] sm:max-w-md">
      <div className="rounded-2xl border border-emerald-900/30 bg-emerald-950/95 text-ivory-50 shadow-card-hover backdrop-blur-md overflow-hidden">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="w-full flex items-center justify-between gap-3 px-3.5 py-2 text-xs font-semibold hover:bg-emerald-900/80 transition-colors"
          aria-expanded={open}
        >
          <span className="inline-flex items-center gap-1.5 text-gold-200">
            <Bug className="h-3.5 w-3.5" aria-hidden="true" />
            Dev API Diagnostics ({entries.length})
          </span>
          {open ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
        </button>

        {open && (
          <div className="max-h-72 overflow-y-auto border-t border-gold-400/25 p-3 space-y-2 text-[11px]">
            <div className="flex items-center justify-between text-ivory-200/70">
              <span>Keys are never logged or shown.</span>
              {entries.length > 0 && (
                <button
                  type="button"
                  onClick={clear}
                  className="inline-flex items-center gap-1 text-gold-200 hover:underline"
                >
                  <Trash2 className="h-3 w-3" /> Clear
                </button>
              )}
            </div>

            {entries.length === 0 ? (
              <p className="py-2 text-ivory-200/60">
                No API calls recorded yet. Trigger OSRM Routes, Overpass Places, Nominatim, or Gemini to inspect live responses.
              </p>
            ) : (
              entries.map((e) => (
                <div
                  key={e.id}
                  className={cn(
                    'rounded-xl border p-2.5 space-y-1',
                    e.requestStatus === 'success'
                      ? 'border-emerald-500/35 bg-emerald-900/60'
                      : 'border-red-400/40 bg-red-950/50'
                  )}
                >
                  <div className="flex items-center justify-between gap-2 font-bold">
                    <span className="truncate text-gold-200">{e.apiProvider}</span>
                    <span className="text-[10px] font-mono">
                      HTTP {e.httpStatus} · {e.apiStatus}
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-ivory-200/80 truncate">
                    {e.endpoint} · {e.timestamp}
                  </div>
                  {e.origin && (
                    <div className="text-[10px]">
                      Origin: {e.origin.latitude.toFixed(4)}, {e.origin.longitude.toFixed(4)}
                    </div>
                  )}
                  {e.destination && (
                    <div className="text-[10px]">
                      Dest: {e.destination.latitude.toFixed(4)}, {e.destination.longitude.toFixed(4)}
                    </div>
                  )}
                  {(e.distanceKm !== undefined && e.distanceKm !== null) && (
                    <div className="text-[10px] text-emerald-200">
                      Road Distance: {e.distanceKm} km · Duration: {e.durationMinutes ?? '—'} min ·{' '}
                      Cache: {e.cached ? 'HIT' : 'MISS'}
                    </div>
                  )}
                  {e.errorMessage && (
                    <div className="text-[10px] text-red-200 break-words">
                      Error: {e.errorMessage}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
