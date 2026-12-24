import { Link } from 'react-router-dom';
import { ThemeHeaderRibbon } from './theme/ThemeDecor';
import { ThemeSwitcher } from './theme/ThemeSwitcher';

interface AppHeaderProps {
  activeRoute: 'quiz' | 'about' | 'admin' | 'login';
  onAction?: () => void;
  actionLabel?: string;
}

export function AppHeader({ activeRoute, onAction, actionLabel }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-border bg-surface/90 backdrop-blur-md transition-colors">
      <ThemeHeaderRibbon />
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 sm:gap-6 px-3 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm sm:text-base font-semibold tracking-tight text-ink whitespace-nowrap shrink-0"
        >
          <span
            aria-hidden="true"
            className="hidden sm:inline-flex h-7 w-7 items-center justify-center rounded-lg bg-accent font-serif text-sm font-semibold text-accent-fg shadow-xs"
          >
            D
          </span>
          <span>Dasoasmi</span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm text-ink-secondary min-w-0"
        >
          <Link
            to="/"
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-ink ${
              activeRoute === 'quiz' ? 'font-semibold text-ink' : ''
            }`}
          >
            <span className="sm:hidden">Quiz</span>
            <span className="hidden sm:inline">Daily Quiz</span>
          </Link>
          <Link
            to="/about"
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-ink ${
              activeRoute === 'about' ? 'font-semibold text-ink' : ''
            }`}
          >
            About
          </Link>
          <Link
            to="/admin"
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-ink ${
              activeRoute === 'admin' || activeRoute === 'login'
                ? 'font-semibold text-ink'
                : ''
            }`}
          >
            Admin
          </Link>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <ThemeSwitcher />
          {onAction && actionLabel ? (
            <button
              type="button"
              onClick={onAction}
              className="rounded-lg border border-border bg-surface px-2.5 sm:px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted whitespace-nowrap shrink-0"
            >
              {actionLabel}
            </button>
          ) : activeRoute === 'quiz' || activeRoute === 'about' ? (
            <Link
              to="/admin"
              className="hidden sm:inline-flex rounded-lg border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted whitespace-nowrap shrink-0"
            >
              Admin Portal
            </Link>
          ) : (
            <Link
              to="/"
              className="hidden sm:inline-flex rounded-lg border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface-muted whitespace-nowrap shrink-0"
            >
              Participant View
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
