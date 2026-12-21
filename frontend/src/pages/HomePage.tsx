import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Search,
  Sparkles,
  Route,
  Map as MapIcon,
  Compass,
  ArrowRight,
  Info,
  Navigation,
} from 'lucide-react';
import { useTemples, useBackendHealth } from '@/features/temples/hooks/useTemples';
import { TempleCard } from '@/components/TempleCard';
import { LocationStatusPill } from '@/components/LocationStatusPill';
import { useAppStore } from '@/stores/useAppStore';
import { calculateStraightLineKm } from '@/utils/geo';

const CURATED_CIRCUITS = [
  {
    id: 'chidambaram-core',
    title: 'Chidambaram Sacred Core',
    description: 'Nataraja Temple, Thillai Kali Amman & Thiruvetkalam Pasupatheswarar',
    templeIds: ['chidambaram-nataraja', 'thillai-kali-amman', 'thiruvetkalam-pasupatheswarar'],
    tag: 'Suggested Route',
  },
  {
    id: 'sirkazhi-healing',
    title: 'Sirkazhi & Healing Circuit',
    description: 'Chidambaram Nataraja, Sattanathar Sirkazhi & Vaitheeswaran Koil',
    templeIds: ['chidambaram-nataraja', 'sattanathar-sirkazhi', 'vaitheeswaran-koil'],
    tag: 'Shaiva Trail',
  },
  {
    id: 'heritage-corridor',
    title: 'Chola & Vaishnava Heritage',
    description: 'Gangaikonda Cholapuram, Srimushnam Bhuvaraha & Thirunaraiyur',
    templeIds: ['gangaikonda-cholapuram', 'srimushnam-bhuvaraha', 'thirunaraiyur-soundaryeswarar'],
    tag: 'Suggested Route',
  },
];

export function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const location = useAppStore((s) => s.location);
  const reorderActiveTrip = useAppStore((s) => s.reorderActiveTrip);
  const { temples, dataSource, isBackendOffline, backendDatabase } = useTemples();
  const { data: health } = useBackendHealth();

  const featuredTemples = temples.filter((item) => item.featured);

  const nearbyTemples = [...temples]
    .sort((a, b) => {
      if (!location) return a.popularRank - b.popularRank;
      return calculateStraightLineKm(location, a) - calculateStraightLineKm(location, b);
    })
    .slice(0, 3);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/discover?q=${encodeURIComponent(trimmed)}` : '/discover');
  };

  const handleLoadCircuit = (templeIds: string[]) => {
    reorderActiveTrip(templeIds);
    navigate('/planner');
  };

  return (
    <div className="space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-emerald-950 text-ivory-50 shadow-card-hover">
        <img
          src="/images/hero-chidambaram.jpg"
          alt="Chola Dravidian temple gopuram at golden sunrise"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 emerald-hero-gradient" aria-hidden="true" />
        <div className="relative z-10 p-6 sm:p-10 lg:p-14 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-emerald-950/60 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-200 backdrop-blur-sm">
            <Compass className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
            {t('home.eyebrow')}
          </span>

          <h1 className="mt-4 font-display text-3xl sm:text-5xl lg:text-[3.4rem] font-bold leading-[1.08] text-ivory-50">
            {t('home.heroTitle')}
          </h1>

          <p className="mt-4 text-sm sm:text-base leading-relaxed text-ivory-100/85 max-w-2xl">
            {t('home.heroSubtitle')}
          </p>

          {/* Search Bar */}
          <form
            onSubmit={handleSearch}
            className="mt-6 flex flex-col sm:flex-row gap-2.5 max-w-xl"
            role="search"
          >
            <div className="relative flex-1">
              <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-800/70"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('common.search')}
                className="w-full rounded-2xl border border-ivory-200 bg-ivory-50/95 pl-10 pr-4 py-3 text-sm text-ink-900 placeholder:text-ink-400 shadow-sm focus:border-gold-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-2xl bg-gold-500 px-5 py-3 text-sm font-bold text-emerald-950 hover:bg-gold-400 transition-colors shadow-gold"
            >
              {t('nav.discover')}
            </button>
          </form>

          {/* Hero CTAs */}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/discover"
              className="inline-flex items-center gap-1.5 rounded-full bg-ivory-50/15 border border-ivory-50/30 px-4 py-2 text-xs font-semibold text-ivory-50 backdrop-blur-sm hover:bg-ivory-50/25 transition-colors"
            >
              {t('home.exploreTemples')}
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/planner"
              className="inline-flex items-center gap-1.5 rounded-full bg-ivory-50/15 border border-ivory-50/30 px-4 py-2 text-xs font-semibold text-ivory-50 backdrop-blur-sm hover:bg-ivory-50/25 transition-colors"
            >
              <Route className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
              {t('home.planPilgrimage')}
            </Link>
            <Link
              to="/assistant"
              className="inline-flex items-center gap-1.5 rounded-full bg-ivory-50/15 border border-ivory-50/30 px-4 py-2 text-xs font-semibold text-ivory-50 backdrop-blur-sm hover:bg-ivory-50/25 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5 text-gold-400" aria-hidden="true" />
              {t('home.askAssistant')}
            </Link>
          </div>
        </div>
      </section>

      {/* Mobile Location Prompt + Transparent Status Notice */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="temple-card-surface p-4 flex flex-col justify-between gap-3">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-700">
            {t('onboarding.locationTitle')}
          </div>
          <LocationStatusPill showManualFallback />
          <p className="text-xs text-ink-500">{t('location.helper')}</p>
        </div>

        <div className="lg:col-span-2 rounded-2xl border border-gold-400/45 bg-gold-100/55 p-4 flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-900 text-gold-400">
            <Info className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-sans text-sm font-bold text-emerald-950">
              {dataSource === 'live_api'
                ? `Connected to FastAPI Backend (${backendDatabase || 'db'}) · ${health?.templeCount ?? temples.length} Curated Temples · ${health?.tripCount ?? 0} Saved Trips`
                : isBackendOffline
                  ? 'Live data unavailable — displaying local reference directory'
                  : t('home.statusBannerTitle')}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-700">
              {dataSource === 'live_api'
                ? `Maps: OpenStreetMap + Leaflet (Free) · Routing: OSRM (${health?.integrations.osrmPublicDemo ? 'public demo' : 'self-hosted'}) · Discovery: Overpass · Geocoding: Nominatim (Free) · AI: Gemini (${health?.integrations.geminiModel || 'gemini-3.5-flash-lite'}): ${health?.integrations.geminiConfigured ? 'Ready' : 'Key missing'} · Login-free.`
                : t('home.statusBannerBody')}
            </p>
          </div>
        </div>
      </section>

      {/* Quick Actions */}
      <section>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-emerald-950 mb-4">
          {t('home.quickActionsTitle')}
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { to: '/map', title: t('nav.map'), desc: 'OpenStreetMap & GPS', Icon: MapIcon },
            { to: '/planner', title: t('nav.planner'), desc: 'OSRM route optimizer', Icon: Route },
            { to: '/assistant', title: t('nav.assistant'), desc: 'Voice & Gemini AI', Icon: Sparkles },
            { to: '/navigate', title: t('nav.navigate'), desc: 'OSM directions handoff', Icon: Navigation },
          ].map(({ to, title, desc, Icon }) => (
            <Link
              key={to}
              to={to}
              className="temple-card-surface p-4 flex items-center gap-3 group"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-900 text-gold-400 group-hover:bg-emerald-800 transition-colors">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-emerald-950 truncate">{title}</div>
                <div className="text-xs text-ink-500 truncate">{desc}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Temples Around You */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-emerald-950">
              {t('home.nearbyTitle')}
            </h2>
            <p className="text-xs text-ink-500 mt-0.5">
              {location
                ? `Sorted by straight-line distance from ${location.label || 'your GPS position'}`
                : 'Enable GPS or select Chidambaram Center to sort by straight-line proximity'}
            </p>
          </div>
          <Link
            to="/discover"
            className="text-xs font-semibold text-emerald-800 hover:text-gold-700 inline-flex items-center gap-1 shrink-0"
          >
            {t('home.exploreTemples')}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {nearbyTemples.map((temple) => (
            <TempleCard key={temple.id} temple={temple} />
          ))}
        </div>
      </section>

      {/* Featured Sacred Sites */}
      <section>
        <div className="gold-hairline mb-8" />
        <div className="flex items-end justify-between gap-4 mb-4">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-emerald-950">
            {t('home.featuredTitle')}
          </h2>
          <Link
            to="/map"
            className="text-xs font-semibold text-emerald-800 hover:text-gold-700 inline-flex items-center gap-1 shrink-0"
          >
            {t('nav.map')}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {featuredTemples.map((temple) => (
            <TempleCard key={temple.id} temple={temple} />
          ))}
        </div>
      </section>

      {/* Suggested Pilgrimage Circuits (No invented road distances/ETAs!) */}
      <section>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-emerald-950 mb-4">
          {t('home.curatedRoutesTitle')}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {CURATED_CIRCUITS.map((circuit) => (
            <div
              key={circuit.id}
              className="temple-card-surface p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-900">
                  {circuit.tag} · {circuit.templeIds.length} stops
                </span>
                <h3 className="mt-2.5 font-display text-2xl font-bold text-emerald-950">
                  {circuit.title}
                </h3>
                <p className="mt-1.5 text-sm text-ink-600 leading-relaxed">
                  {circuit.description}
                </p>
              </div>
              <div className="pt-3 border-t border-ivory-200 flex items-center justify-between gap-2">
                <span className="text-[11px] text-ink-400">
                  {t('common.roadDistancePending')}
                </span>
                <button
                  type="button"
                  onClick={() => handleLoadCircuit(circuit.templeIds)}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-900 px-3 py-1.5 text-xs font-semibold text-ivory-50 hover:bg-emerald-800 transition-colors shrink-0"
                >
                  Load
                  <ArrowRight className="h-3 w-3 text-gold-400" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
