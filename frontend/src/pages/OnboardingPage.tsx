import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LocateFixed, Sparkles, Check, ArrowRight, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { useAppStore } from '@/stores/useAppStore';
import { useGeolocation } from '@/hooks/useGeolocation';
import type { DeityTradition } from '@/types/temple';
import { cn } from '@/utils/format';

const TRADITIONS: Array<{ id: DeityTradition; label: string }> = [
  { id: 'shiva', label: 'Shiva (Shaiva)' },
  { id: 'vishnu', label: 'Vishnu (Vaishnava)' },
  { id: 'shakti', label: 'Shakti (Amman)' },
  { id: 'ganesha', label: 'Ganesha (Vinayakar)' },
  { id: 'murugan', label: 'Murugan (Subramanya)' },
];

export function OnboardingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const preferences = useAppStore((s) => s.preferences);
  const updatePreferences = useAppStore((s) => s.updatePreferences);
  const { location, status, errorMessage, detectLocation, setManualReference } = useGeolocation();

  const toggleTradition = (id: DeityTradition) => {
    const exists = preferences.preferredTraditions.includes(id);
    const next = exists
      ? preferences.preferredTraditions.filter((item) => item !== id)
      : [...preferences.preferredTraditions, id];
    updatePreferences({ preferredTraditions: next });
  };

  const handleContinue = () => {
    completeOnboarding();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-emerald-950 text-ivory-50 flex flex-col lg:flex-row">
      {/* Left Visual Hero Panel */}
      <div className="relative lg:w-1/2 min-h-[260px] lg:min-h-screen overflow-hidden">
        <img
          src="/images/hero-chidambaram.jpg"
          alt="Chola Dravidian temple gopuram at golden sunrise"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 emerald-hero-gradient" aria-hidden="true" />
        <div className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-10 lg:p-12">
          <BrandLogo inverted />
          <div className="mt-10 lg:mt-auto max-w-lg">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-400/45 bg-emerald-950/60 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-200">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {t('onboarding.badge')}
            </span>
            <h1 className="mt-4 font-display text-3xl sm:text-5xl font-bold leading-tight text-ivory-50">
              {t('onboarding.title')}
            </h1>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-ivory-200/85">
              {t('onboarding.subtitle')}
            </p>
          </div>
        </div>
      </div>

      {/* Right Setup Controls Panel */}
      <div className="lg:w-1/2 bg-ivory-100 text-ink-900 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-lg space-y-6">
          {/* Step 1: Language */}
          <section className="temple-card-surface p-5">
            <h2 className="font-display text-2xl font-bold text-emerald-950">
              {t('onboarding.languageTitle')}
            </h2>
            <div className="mt-3">
              <LanguageSwitcher />
            </div>
          </section>

          {/* Step 2: Location Permission */}
          <section className="temple-card-surface p-5 space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-900 text-gold-400">
                <LocateFixed className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-2xl font-bold text-emerald-950">
                  {t('onboarding.locationTitle')}
                </h2>
                <p className="mt-1 text-sm text-ink-500">{t('onboarding.locationDesc')}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => void detectLocation()}
                disabled={status === 'requesting'}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-ivory-50 hover:bg-emerald-800 transition-colors disabled:opacity-60"
              >
                <LocateFixed className="h-4 w-4 text-gold-400" aria-hidden="true" />
                {status === 'requesting' ? t('location.requesting') : t('common.detectLocation')}
              </button>
              <button
                type="button"
                onClick={() =>
                  setManualReference({
                    latitude: 11.4,
                    longitude: 79.6939,
                    label: 'Chidambaram Center',
                    source: 'manual',
                  })
                }
                className="inline-flex items-center rounded-xl border border-gold-500/50 bg-gold-100/70 px-4 py-2.5 text-sm font-semibold text-gold-700 hover:bg-gold-100 transition-colors"
              >
                {t('common.useChidambaram')}
              </button>
            </div>

            {location && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-500/25 px-3 py-2 text-xs font-medium text-emerald-900">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                <span>
                  {location.source === 'gps' ? t('location.detectedGps') : location.label} (
                  {location.latitude.toFixed(4)}° N, {location.longitude.toFixed(4)}° E)
                </span>
              </div>
            )}

            {errorMessage && (
              <p className="text-xs font-medium text-temple-vermilion" role="alert">
                {errorMessage}
              </p>
            )}
          </section>

          {/* Step 3: Preferred Traditions */}
          <section className="temple-card-surface p-5">
            <h2 className="font-display text-2xl font-bold text-emerald-950">
              {t('onboarding.preferencesTitle')}
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {TRADITIONS.map((item) => {
                const active = preferences.preferredTraditions.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleTradition(item.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all',
                      active
                        ? 'bg-emerald-900 border-emerald-900 text-ivory-50'
                        : 'bg-ivory-50 border-ivory-300 text-ink-700 hover:border-gold-500'
                    )}
                  >
                    {active && <Check className="h-3.5 w-3.5 text-gold-400" />}
                    {item.label}
                  </button>
                );
              })}
            </div>
          </section>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleContinue}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-900 px-6 py-3.5 text-sm font-semibold text-ivory-50 shadow-card hover:bg-emerald-800 transition-colors"
            >
              {t('onboarding.getStarted')}
              <ArrowRight className="h-4 w-4 text-gold-400" aria-hidden="true" />
            </button>
            {!location && (
              <button
                type="button"
                onClick={handleContinue}
                className="rounded-2xl border border-ivory-300 bg-ivory-50 px-5 py-3.5 text-sm font-semibold text-ink-700 hover:border-emerald-700/40 transition-colors"
              >
                {t('onboarding.skipLocation')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
