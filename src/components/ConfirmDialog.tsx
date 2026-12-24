import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  holdDurationMs?: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  holdDurationMs = 1500,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const triggeredRef = useRef(false);

  const stopHold = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    startTimeRef.current = null;
    setHolding(false);
    setProgress(0);
  }, []);

  useEffect(() => {
    if (!open || busy) {
      stopHold();
      triggeredRef.current = false;
    }
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [open, busy, stopHold]);

  const startHold = useCallback(() => {
    if (busy || triggeredRef.current || rafRef.current !== null) return;
    setHolding(true);
    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      if (startTimeRef.current === null) return;
      const elapsed = now - startTimeRef.current;
      const nextProgress = Math.min(1, elapsed / holdDurationMs);
      setProgress(nextProgress);

      if (nextProgress >= 1) {
        rafRef.current = null;
        startTimeRef.current = null;
        triggeredRef.current = true;
        setHolding(false);
        onConfirm();
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [busy, holdDurationMs, onConfirm]);

  if (!open) return null;

  const holdLabel = busy
    ? 'Please wait…'
    : holding
      ? `Hold… (${Math.round(progress * 100)}%)`
      : `Hold to ${confirmLabel}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <h2
            id="confirm-dialog-title"
            className="text-base font-semibold text-ink"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close dialog"
            className="rounded-md p-1 text-ink-muted hover:bg-surface-muted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
          {description}
        </p>

        {destructive && !busy && (
          <p className="mt-3 text-xs text-ink-muted">
            Press and hold the button for {(holdDurationMs / 1000).toFixed(1)}s to confirm this action.
          </p>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-muted transition-colors whitespace-nowrap"
          >
            {cancelLabel}
          </button>

          {destructive ? (
            <button
              type="button"
              disabled={busy}
              onPointerDown={(e) => {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                startHold();
              }}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              onContextMenu={(e) => e.preventDefault()}
              onKeyDown={(e) => {
                if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                  e.preventDefault();
                  startHold();
                }
              }}
              onKeyUp={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  stopHold();
                }
              }}
              onBlur={stopHold}
              aria-label={`Press and hold to ${confirmLabel}`}
              className={`relative overflow-hidden select-none touch-none rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-sm font-medium text-[#991B1B] transition-colors whitespace-nowrap ${
                busy ? 'opacity-60' : 'hover:bg-[#FEE2E2]'
              }`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#991B1B]"
                style={{
                  transformOrigin: 'left center',
                  transform: `scaleX(${progress})`,
                }}
              />
              <span className="relative z-10">{holdLabel}</span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center text-white"
                style={{
                  clipPath: `inset(0 ${(1 - progress) * 100}% 0 0)`,
                }}
              >
                {holdLabel}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onConfirm}
              disabled={busy}
              className={`rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-fg transition-colors hover:bg-accent-hover whitespace-nowrap ${
                busy ? 'opacity-60' : ''
              }`}
            >
              {busy ? 'Please wait…' : confirmLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
