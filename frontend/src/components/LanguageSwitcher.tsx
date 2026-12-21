import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import type { SupportedLanguage } from '@/types/temple';
import { cn } from '@/utils/format';

const LANGUAGES: Array<{ code: SupportedLanguage; native: string; short: string }> = [
  { code: 'en', native: 'English', short: 'EN' },
  { code: 'ta', native: 'தமிழ்', short: 'த' },
  { code: 'te', native: 'తెలుగు', short: 'తె' },
];

interface LanguageSwitcherProps {
  compact?: boolean;
  inverted?: boolean;
  className?: string;
}

export function LanguageSwitcher({
  compact = false,
  inverted = false,
  className,
}: LanguageSwitcherProps) {
  const { i18n } = useTranslation();
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);

  const handleSelect = (code: SupportedLanguage) => {
    setLanguage(code);
    void i18n.changeLanguage(code);
    document.documentElement.lang = code;
  };

  return (
    <div
      role="group"
      aria-label="Language selector"
      className={cn(
        'inline-flex items-center rounded-full border p-0.5',
        inverted
          ? 'border-gold-400/35 bg-emerald-950/60'
          : 'border-ivory-300 bg-ivory-50',
        className
      )}
    >
      {!compact && (
        <Globe
          className={cn(
            'ml-2 mr-1 h-3.5 w-3.5 shrink-0',
            inverted ? 'text-gold-200' : 'text-emerald-700'
          )}
          aria-hidden="true"
        />
      )}
      {LANGUAGES.map((item) => {
        const active = language === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => handleSelect(item.code)}
            aria-pressed={active}
            className={cn(
              'rounded-full px-2.5 py-1 text-xs font-semibold transition-all whitespace-nowrap',
              active
                ? inverted
                  ? 'bg-gold-500 text-emerald-950 shadow-sm'
                  : 'bg-emerald-900 text-ivory-50 shadow-sm'
                : inverted
                  ? 'text-ivory-100/80 hover:text-ivory-50'
                  : 'text-ink-700 hover:bg-ivory-200/70'
            )}
          >
            {compact ? item.short : item.native}
          </button>
        );
      })}
    </div>
  );
}
