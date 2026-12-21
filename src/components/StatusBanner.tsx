import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export type BannerTone = 'info' | 'success' | 'warning' | 'error';

interface StatusBannerProps {
  tone: BannerTone;
  title?: string;
  message: string;
  className?: string;
}

const TONE_STYLES: Record<
  BannerTone,
  { wrap: string; iconColor: string; Icon: typeof Info }
> = {
  info: {
    wrap: 'bg-[#EEF2F7] border-[#CBD2DB] text-[#1E3A5F]',
    iconColor: 'text-[#1E3A5F]',
    Icon: Info,
  },
  success: {
    wrap: 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]',
    iconColor: 'text-[#166534]',
    Icon: CheckCircle2,
  },
  warning: {
    wrap: 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]',
    iconColor: 'text-[#92400E]',
    Icon: AlertTriangle,
  },
  error: {
    wrap: 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]',
    iconColor: 'text-[#991B1B]',
    Icon: AlertCircle,
  },
};

export function StatusBanner({
  tone,
  title,
  message,
  className = '',
}: StatusBannerProps) {
  const { wrap, iconColor, Icon } = TONE_STYLES[tone];
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${wrap} ${className}`}
    >
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="min-w-0 leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        <p className={title ? 'mt-0.5' : ''}>{message}</p>
      </div>
    </div>
  );
}
