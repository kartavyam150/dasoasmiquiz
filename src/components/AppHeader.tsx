import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { ThemeHeaderRibbon } from './theme/ThemeDecor';
import { ThemeSwitcher } from './theme/ThemeSwitcher';

const HOLD_TO_POSTER_MS = 1200;

interface AppHeaderProps {
  activeRoute: 'quiz' | 'about' | 'admin' | 'login';
  onAction?: () => void;
  actionLabel?: string;
}

export function AppHeader({ activeRoute, onAction, actionLabel }: AppHeaderProps) {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const holdTriggeredRef = useRef(false);

  const stopHold = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    startRef.current = null;
    setHoldProgress(0);
  }, []);

  const startHold = useCallback(() => {
    if (rafRef.current !== null) return;
    holdTriggeredRef.current = false;
    startRef.current = performance.now();

    const tick = (now: number) => {
      if (startRef.current === null) return;
      const pct = Math.min(1, (now - startRef.current) / HOLD_TO_POSTER_MS);
      setHoldProgress(pct);
      if (pct >= 1) {
        rafRef.current = null;
        startRef.current = null;
        holdTriggeredRef.current = true;
        setHoldProgress(0);
        navigate('/poster');
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, [navigate]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems: {
    key: 'quiz' | 'about' | 'admin';
    to: string;
    label: string;
    shortLabel?: string;
    active: boolean;
  }[] = [
    { key: 'quiz', to: '/', label: 'Daily Quiz', shortLabel: 'Quiz', active: activeRoute === 'quiz' },
    { key: 'about', to: '/about', label: 'About', active: activeRoute === 'about' },
    {
      key: 'admin',
      to: '/admin',
      label: 'Admin',
      active: activeRoute === 'admin' || activeRoute === 'login',
    },
  ];

  return (
    <header
      className={`sticky top-0 z-30 w-full border-b border-border bg-surface/90 backdrop-blur-md transition-all duration-200 ${
        scrolled ? 'shadow-sm' : ''
      }`}
    >
      <ThemeHeaderRibbon />
      <div
        className={`mx-auto flex w-full max-w-6xl items-center justify-between gap-2 sm:gap-6 px-3 sm:px-6 transition-[height] duration-200 ${
          scrolled ? 'h-12' : 'h-14'
        }`}
      >
        <Link
          to="/"
          title="Click for Daily Quiz · Press and hold for QR Poster"
          onPointerDown={(e) => {
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            startHold();
          }}
          onPointerUp={stopHold}
          onPointerLeave={stopHold}
          onPointerCancel={stopHold}
          onContextMenu={(e) => e.preventDefault()}
          onClick={(e) => {
            if (holdTriggeredRef.current) {
              e.preventDefault();
              holdTriggeredRef.current = false;
            }
          }}
          className="relative inline-flex select-none touch-none items-center gap-2 py-1 text-sm sm:text-base font-semibold tracking-tight text-ink whitespace-nowrap shrink-0"
        >
          <span
            aria-hidden="true"
            className={`hidden sm:inline-flex items-center justify-center rounded-lg bg-accent font-serif text-sm font-semibold text-accent-fg shadow-xs transition-all duration-200 ${
              scrolled ? 'h-6 w-6 text-xs' : 'h-7 w-7'
            }`}
          >
            D
          </span>
          <span>Dasoasmi</span>
          {holdProgress > 0 && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left rounded-full bg-accent"
              style={{ transform: `scaleX(${holdProgress})` }}
            />
          )}
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex h-full items-center gap-3 sm:gap-6 text-xs sm:text-sm text-ink-secondary min-w-0"
        >
          {navItems.map((item) => (
            <Link
              key={item.key}
              to={item.to}
              className={`relative flex h-full items-center whitespace-nowrap shrink-0 transition-colors hover:text-ink ${
                item.active ? 'font-semibold text-ink' : ''
              }`}
            >
              {item.shortLabel ? (
                <>
                  <span className="sm:hidden">{item.shortLabel}</span>
                  <span className="hidden sm:inline">{item.label}</span>
                </>
              ) : (
                item.label
              )}
              {item.active && (
                <motion.span
                  layoutId="primary-nav-underline"
                  transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                  className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-accent"
                />
              )}
            </Link>
          ))}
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
