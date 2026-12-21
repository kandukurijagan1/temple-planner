import { useTranslation } from 'react-i18next';
import { ShieldCheck, Info, AlertTriangle } from 'lucide-react';
import type { VerificationStatus } from '@/types/temple';
import { cn } from '@/utils/format';

interface VerificationBadgeProps {
  status: VerificationStatus;
  className?: string;
}

export function VerificationBadge({ status, className }: VerificationBadgeProps) {
  const { t } = useTranslation();

  const styles: Record<VerificationStatus, { wrap: string; Icon: typeof ShieldCheck }> = {
    official_verified: {
      wrap: 'bg-emerald-100 text-emerald-900 border-emerald-500/30',
      Icon: ShieldCheck,
    },
    cross_checked_reference: {
      wrap: 'bg-gold-100 text-gold-700 border-gold-500/35',
      Icon: Info,
    },
    needs_local_confirmation: {
      wrap: 'bg-amber-50 text-amber-800 border-amber-400/40',
      Icon: AlertTriangle,
    },
  };

  const { wrap, Icon } = styles[status];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap',
        wrap,
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{t(`verification.${status}`)}</span>
    </span>
  );
}
