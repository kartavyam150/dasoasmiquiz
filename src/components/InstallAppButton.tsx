import { useState } from 'react';
import { Download, Share } from 'lucide-react';
import { useInstallPrompt } from '../hooks/useInstallPrompt';

interface InstallAppButtonProps {
  className?: string;
  label?: string;
}

export function InstallAppButton({
  className = '',
  label = 'Install App',
}: InstallAppButtonProps) {
  const { canPrompt, isIos, canShow, promptInstall } = useInstallPrompt();
  const [showTip, setShowTip] = useState(false);

  if (!canShow) return null;

  const handleClick = async () => {
    if (canPrompt) {
      const result = await promptInstall();
      if (result === 'unavailable') {
        setShowTip(true);
      }
      return;
    }
    setShowTip((prev) => !prev);
  };

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-border-strong bg-surface px-4 py-2 text-xs sm:text-sm font-medium text-ink transition-colors hover:bg-surface-muted whitespace-nowrap"
      >
        <Download className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
        <span>{label}</span>
      </button>

      {showTip && (
        <p className="inline-flex max-w-sm items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-center text-[11px] text-ink-secondary">
          <Share className="h-3 w-3 shrink-0 text-accent" aria-hidden="true" />
          <span>
            {isIos ? (
              <>
                Tap <strong>Share</strong> in Safari, then <strong>Add to Home Screen</strong>.
              </>
            ) : (
              <>
                Open your browser menu (<strong>⋮</strong>) and tap{' '}
                <strong>Install app / Add to Home Screen</strong>.
              </>
            )}
          </span>
        </p>
      )}
    </div>
  );
}
