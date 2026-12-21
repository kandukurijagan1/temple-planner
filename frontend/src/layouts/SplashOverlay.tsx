import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '@/stores/useAppStore';

export function SplashOverlay() {
  const { t } = useTranslation();
  const showSplash = useAppStore((s) => s.showSplash);
  const dismissSplash = useAppStore((s) => s.dismissSplash);

  useEffect(() => {
    if (!showSplash) return;
    const timer = window.setTimeout(() => {
      dismissSplash();
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [showSplash, dismissSplash]);

  if (!showSplash) return null;

  return (
    <div
      role="status"
      aria-label="Loading AI Temple Explorer"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-emerald-950 text-ivory-50 px-6"
    >
      <div className="absolute inset-0 kolam-bg opacity-40" aria-hidden="true" />
      <div className="relative flex flex-col items-center text-center animate-fade-up">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-900 border border-gold-400/50 shadow-gold animate-pulse-soft">
          <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden="true">
            <path d="M16 49h32v3H16z" fill="#C49A45" />
            <path d="M19 44h26l-2 5H21z" fill="#D4B062" />
            <path d="M22 37h20l-1.8 7H23.8z" fill="#EEDCA9" />
            <path d="M25 30h14l-1.5 7h-11z" fill="#D4B062" />
            <path d="M28 23h8l-1 7h-6z" fill="#C49A45" />
            <path d="M32 13l5 10H27z" fill="#EEDCA9" />
            <circle cx="32" cy="11" r="2.4" fill="#C49A45" />
            <path d="M29 49v-6a3 3 0 0 1 6 0v6" fill="#07221B" />
          </svg>
        </div>

        <h1 className="mt-6 font-display text-3xl sm:text-4xl font-bold tracking-tight text-ivory-50">
          {t('app.name')}
        </h1>
        <p className="mt-2 text-xs uppercase tracking-[0.26em] text-gold-200/90">
          {t('app.region')}
        </p>

        <div className="mt-8 h-0.5 w-44 overflow-hidden rounded-full bg-emerald-800">
          <div
            className="h-full w-full animate-shimmer-gold"
            style={{
              background:
                'linear-gradient(90deg, rgba(196,154,69,0.15) 0%, #EEDCA9 50%, rgba(196,154,69,0.15) 100%)',
              backgroundSize: '200% 100%',
            }}
          />
        </div>

        <button
          type="button"
          onClick={dismissSplash}
          className="mt-7 text-xs font-medium text-gold-200/80 hover:text-ivory-50 underline underline-offset-4 transition-colors"
        >
          {t('app.skipSplash')}
        </button>
      </div>
    </div>
  );
}
