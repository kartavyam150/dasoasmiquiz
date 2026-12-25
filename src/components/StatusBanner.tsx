import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { motion } from 'framer-motion';

export type BannerTone = 'info' | 'success' | 'warning' | 'error';

interface StatusBannerProps {
  tone: BannerTone;
  title?: string;
  message: string;
  className?: string;
}

const TONE_ICONS: Record<BannerTone, typeof Info> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
};

const TONE_STYLES: Record<BannerTone, React.CSSProperties> = {
  info: {
    backgroundColor: 'var(--theme-accent-soft)',
    borderColor: 'var(--theme-border-strong)',
    color: 'var(--theme-ink)',
  },
  success: {
    backgroundColor: 'var(--status-success-bg, #f0fdf4)',
    borderColor: 'var(--status-success-border, #bbf7d0)',
    color: 'var(--status-success-fg, #166534)',
  },
  warning: {
    backgroundColor: 'var(--status-warning-bg, #fffbeb)',
    borderColor: 'var(--status-warning-border, #fde68a)',
    color: 'var(--status-warning-fg, #92400e)',
  },
  error: {
    backgroundColor: 'var(--status-error-bg, #fef2f2)',
    borderColor: 'var(--status-error-border, #fecaca)',
    color: 'var(--status-error-fg, #991b1b)',
  },
};

export function StatusBanner({
  tone,
  title,
  message,
  className = '',
}: StatusBannerProps) {
  const Icon = TONE_ICONS[tone];
  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      role={tone === 'error' ? 'alert' : 'status'}
      style={TONE_STYLES[tone]}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${className}`}
    >
      <Icon
        className={`mt-0.5 h-4 w-4 shrink-0 ${tone === 'info' ? 'text-accent' : ''}`}
        aria-hidden="true"
      />
      <div className="min-w-0 leading-relaxed">
        {title && <p className="font-semibold">{title}</p>}
        <p className={title ? 'mt-0.5' : ''}>{message}</p>
      </div>
    </motion.div>
  );
}
