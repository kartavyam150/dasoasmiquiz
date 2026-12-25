import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Palette, RotateCcw } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export function ThemeSwitcher() {
  const {
    effectiveTheme,
    globalConfig,
    visibleThemes,
    canUserSwitch,
    setUserTheme,
    clearUserTheme,
  } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  if (!canUserSwitch) return null;

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Choose theme"
        aria-expanded={open}
        className="inline-flex h-8 w-8 sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-0 sm:px-2.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted whitespace-nowrap"
      >
        <Palette className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
        <span className="hidden md:inline">Theme</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: -4 }}
            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
            style={{ transformOrigin: 'top right' }}
            role="menu"
            aria-label="Theme options"
            className="absolute right-0 mt-2 w-60 rounded-xl border border-border bg-surface p-1.5 shadow-xl z-50"
          >
            <p className="px-2.5 py-1.5 text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Choose Theme
            </p>
            {visibleThemes.map((theme) => {
              const active = effectiveTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setUserTheme(theme.id);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                    active ? 'bg-accent-soft text-ink' : 'hover:bg-surface-muted text-ink-secondary'
                  }`}
                >
                  <span className="flex shrink-0 -space-x-1" aria-hidden="true">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: theme.swatches[0] }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: theme.swatches[2] }}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-ink">
                      {theme.name}
                    </span>
                    <span className="block truncate text-[10px] text-ink-muted">
                      {theme.badgeLabel}
                    </span>
                  </span>
                  {active && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                  )}
                </button>
              );
            })}

            {effectiveTheme !== globalConfig.activeTheme && (
              <button
                type="button"
                onClick={() => {
                  clearUserTheme();
                  setOpen(false);
                }}
                className="mt-1 flex w-full items-center gap-2 border-t border-border px-2.5 pt-2 pb-1.5 text-[11px] font-medium text-ink-muted hover:text-ink"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Use event default
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
