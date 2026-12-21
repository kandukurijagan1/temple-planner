import { Outlet, NavLink, Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Home,
  Compass,
  Map as MapIcon,
  Route,
  Sparkles,
  Navigation,
  User,
  Shield,
  WifiOff,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { LocationStatusPill } from '@/components/LocationStatusPill';
import { DevDiagnosticsPanel } from '@/components/DevDiagnosticsPanel';
import { useAppStore } from '@/stores/useAppStore';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { cn } from '@/utils/format';

export function AppShell() {
  const { t } = useTranslation();
  const location = useLocation();
  const tripCount = useAppStore((s) => s.activeTripTempleIds.length);
  const { isOnline } = useNetworkStatus();

  const navItems = [
    { to: '/', label: t('nav.home'), Icon: Home, end: true },
    { to: '/discover', label: t('nav.discover'), Icon: Compass },
    { to: '/map', label: t('nav.map'), Icon: MapIcon },
    { to: '/planner', label: t('nav.planner'), Icon: Route, badge: tripCount },
    { to: '/assistant', label: t('nav.assistant'), Icon: Sparkles },
  ];

  const secondaryItems = [
    { to: '/navigate', label: t('nav.navigate'), Icon: Navigation },
    { to: '/profile', label: t('nav.profile'), Icon: User },
    { to: '/privacy', label: t('nav.privacy'), Icon: Shield },
  ];

  const isMapFullBleed = location.pathname === '/map';

  return (
    <div className="min-h-screen flex flex-col bg-ivory-100 text-ink-900">
      {/* Desktop / Tablet Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-ivory-300/90 bg-ivory-50/95 backdrop-blur-md pt-safe">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0">
            <BrandLogo />
          </Link>

          <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
            {navItems.map(({ to, label, Icon, end, badge }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold transition-all',
                    isActive
                      ? 'bg-emerald-900 text-ivory-50 shadow-sm'
                      : 'text-ink-700 hover:bg-ivory-200/70 hover:text-emerald-950'
                  )
                }
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{label}</span>
                {badge && badge > 0 ? (
                  <span className="ml-0.5 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-emerald-950">
                    {badge}
                  </span>
                ) : null}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:block">
              <LocationStatusPill />
            </div>
            <LanguageSwitcher compact className="sm:hidden" />
            <LanguageSwitcher className="hidden sm:inline-flex" />
            <Link
              to="/navigate"
              title={t('nav.navigate')}
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-full border border-ivory-300 bg-ivory-50 text-emerald-900 hover:border-gold-500 transition-colors"
              aria-label={t('nav.navigate')}
            >
              <Navigation className="h-4 w-4" />
            </Link>
            <Link
              to="/profile"
              title={t('nav.profile')}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-ivory-300 bg-ivory-50 text-emerald-900 hover:border-gold-500 transition-colors"
              aria-label={t('nav.profile')}
            >
              <User className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Honest Offline Banner */}
      {!isOnline && (
        <div
          role="status"
          className="bg-amber-100 border-b border-amber-300 px-4 py-2 text-xs text-amber-950"
        >
          <div className="mx-auto max-w-7xl flex items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
            <span>
              <strong>Offline mode:</strong> Saved temples, local trips, and curated details remain
              accessible. Live OSRM routing, Overpass discovery, Nominatim lookup, and Gemini AI
              require internet.
            </span>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main
        className={cn(
          'flex-1 pb-24 lg:pb-12',
          !isMapFullBleed && 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8'
        )}
      >
        <Outlet />
      </main>

      {/* Footer (desktop & tablet) */}
      <footer className="hidden lg:block border-t border-ivory-300/80 bg-emerald-950 text-ivory-100/85">
        <div className="mx-auto max-w-7xl px-8 py-8 flex items-center justify-between gap-6">
          <div className="space-y-1.5">
            <BrandLogo inverted />
            <p className="text-xs text-ivory-200/70 max-w-md pt-1">
              {t('home.heroSubtitle')}
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs font-medium">
            {secondaryItems.map(({ to, label, Icon }) => (
              <Link
                key={to}
                to={to}
                className="inline-flex items-center gap-1.5 text-gold-200/90 hover:text-ivory-50 transition-colors"
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 lg:hidden border-t border-ivory-300/90 bg-ivory-50/95 backdrop-blur-md shadow-nav pb-safe"
      >
        <div className="grid grid-cols-5 gap-1 px-1 pt-1.5">
          {navItems.map(({ to, label, Icon, end, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'relative flex flex-col items-center justify-center rounded-xl py-1.5 text-[10px] font-semibold transition-colors',
                  isActive ? 'text-emerald-900 bg-emerald-50' : 'text-ink-500 hover:text-emerald-900'
                )
              }
            >
              <div className="relative">
                <Icon className="h-5 w-5" aria-hidden="true" />
                {badge && badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-gold-500 px-1 text-[9px] font-bold text-emerald-950">
                    {badge}
                  </span>
                ) : null}
              </div>
              <span className="mt-0.5 truncate max-w-full px-0.5">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
      <DevDiagnosticsPanel />
    </div>
  );
}
