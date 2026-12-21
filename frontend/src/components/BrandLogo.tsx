import { cn } from '@/utils/format';

interface BrandLogoProps {
  className?: string;
  compact?: boolean;
  inverted?: boolean;
}

export function BrandLogo({ className, compact = false, inverted = false }: BrandLogoProps) {
  return (
    <div className={cn('flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
          inverted
            ? 'bg-emerald-950/70 border-gold-400/50'
            : 'bg-emerald-900 border-gold-500/40 shadow-sm'
        )}
      >
        <svg viewBox="0 0 64 64" className="h-7 w-7" aria-hidden="true">
          <path d="M16 49h32v3H16z" fill="#C49A45" />
          <path d="M19 44h26l-2 5H21z" fill="#D4B062" />
          <path d="M22 37h20l-1.8 7H23.8z" fill="#EEDCA9" />
          <path d="M25 30h14l-1.5 7h-11z" fill="#D4B062" />
          <path d="M28 23h8l-1 7h-6z" fill="#C49A45" />
          <path d="M32 13l5 10H27z" fill="#EEDCA9" />
          <circle cx="32" cy="11" r="2.3" fill="#C49A45" />
          <path d="M29 49v-6a3 3 0 0 1 6 0v6" fill="#0B3328" />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div
            className={cn(
              'font-display text-lg font-bold tracking-tight truncate',
              inverted ? 'text-ivory-50' : 'text-emerald-950'
            )}
          >
            AI Temple Explorer
          </div>
          <div
            className={cn(
              'text-[10px] font-medium uppercase tracking-[0.18em] truncate',
              inverted ? 'text-gold-200/90' : 'text-gold-700'
            )}
          >
            Chidambaram · Tamil Nadu
          </div>
        </div>
      )}
    </div>
  );
}
