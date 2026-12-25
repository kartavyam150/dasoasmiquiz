import { motion } from 'framer-motion';

interface ToggleSwitchProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}

export function ToggleSwitch({
  id,
  checked,
  onChange,
  label,
  description,
  disabled = false,
}: ToggleSwitchProps) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className={`block text-sm font-medium ${
            disabled ? 'text-ink-muted' : 'text-ink'
          } cursor-pointer`}
        >
          {label}
        </label>
        {description && (
          <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
            {description}
          </p>
        )}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-0.5 transition-colors ${
          checked
            ? 'border-accent bg-accent justify-end'
            : 'border-border-strong bg-surface-muted justify-start'
        } ${disabled ? 'opacity-50' : ''}`}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 560, damping: 32 }}
          whileTap={disabled ? undefined : { scaleX: 1.28, scaleY: 0.88 }}
          className="block h-4 w-4 rounded-full bg-white shadow-sm"
        />
      </button>
    </div>
  );
}
