import { Link } from 'react-router-dom';

interface AppHeaderProps {
  activeRoute: 'quiz' | 'about' | 'admin' | 'login';
  onAction?: () => void;
  actionLabel?: string;
}

export function AppHeader({ activeRoute, onAction, actionLabel }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#E4E7EC] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6">
        <Link
          to="/"
          className="text-base font-semibold tracking-tight text-[#111827] whitespace-nowrap shrink-0"
        >
          Dasoasmi
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm text-[#4B5563]"
        >
          <Link
            to="/"
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#111827] ${
              activeRoute === 'quiz' ? 'font-medium text-[#111827]' : ''
            }`}
          >
            Daily Quiz
          </Link>
          <Link
            to="/about"
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#111827] ${
              activeRoute === 'about' ? 'font-medium text-[#111827]' : ''
            }`}
          >
            About
          </Link>
          <Link
            to="/admin"
            className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#111827] ${
              activeRoute === 'admin' || activeRoute === 'login'
                ? 'font-medium text-[#111827]'
                : ''
            }`}
          >
            Admin
          </Link>
        </nav>

        <div className={`${onAction && actionLabel ? 'flex' : 'hidden sm:flex'} items-center shrink-0`}>
          {onAction && actionLabel ? (
            <button
              type="button"
              onClick={onAction}
              className="rounded-lg border border-[#E4E7EC] bg-white px-4 py-2 text-xs font-medium text-[#111827] transition-colors hover:bg-[#F0F2F5] whitespace-nowrap shrink-0"
            >
              {actionLabel}
            </button>
          ) : activeRoute === 'quiz' || activeRoute === 'about' ? (
            <Link
              to="/admin"
              className="rounded-lg border border-[#E4E7EC] bg-white px-4 py-2 text-xs font-medium text-[#111827] transition-colors hover:bg-[#F0F2F5] whitespace-nowrap shrink-0"
            >
              Admin Portal
            </Link>
          ) : (
            <Link
              to="/"
              className="rounded-lg border border-[#E4E7EC] bg-white px-4 py-2 text-xs font-medium text-[#111827] transition-colors hover:bg-[#F0F2F5] whitespace-nowrap shrink-0"
            >
              Participant View
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
