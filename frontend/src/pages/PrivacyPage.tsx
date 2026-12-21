import { Link } from 'react-router-dom';
import { ArrowLeft, Shield } from 'lucide-react';

export function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        to="/profile"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-900 hover:text-gold-700"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Profile
      </Link>

      <div className="temple-card-surface p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2.5">
          <Shield className="h-6 w-6 text-gold-700" aria-hidden="true" />
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-emerald-950">
            Privacy &amp; Location Policy
          </h1>
        </div>

        <section className="space-y-2 text-sm text-ink-700 leading-relaxed">
          <h2 className="font-display text-2xl font-bold text-emerald-950">1. Explicit GPS Usage</h2>
          <p>
            AI Temple Explorer reads your device location only when you tap{' '}
            <strong>Detect GPS</strong>. We never track your background location continuously,
            and live GPS coordinates are not persisted to browser storage automatically.
          </p>
        </section>

        <section className="space-y-2 text-sm text-ink-700 leading-relaxed">
          <h2 className="font-display text-2xl font-bold text-emerald-950">2. Free Open Mapping &amp; AI Security</h2>
          <p>
            AI Temple Explorer requires no account, login, or registration. Interactive maps, road
            routing, temple discovery, and geocoding use free OpenStreetMap services (Leaflet, OSRM,
            Overpass API, and Nominatim) with zero paid mapping API keys or billing accounts.
            Requests are throttled and cached locally in the backend database to respect public
            OpenStreetMap usage policies (Nominatim ≤ 1 req/sec, submit-only without autocomplete).
            Only the server-side <code>GEMINI_API_KEY</code> is used by FastAPI for the AI Temple
            Guide — it is never embedded in frontend code or browser bundles.
          </p>
        </section>

        <section className="space-y-2 text-sm text-ink-700 leading-relaxed">
          <h2 className="font-display text-2xl font-bold text-emerald-950">
            3. Verified Data &amp; Transparency
          </h2>
          <p>
            Temple coordinates and historical profiles cite public reference sources. Darshan
            timings are flagged as reference schedules requiring local confirmation. Straight-line
            Haversine distances are always labeled separately from road distances.
          </p>
        </section>
      </div>
    </div>
  );
}
