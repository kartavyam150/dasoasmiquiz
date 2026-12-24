import { useTheme } from '../../context/ThemeContext';

/**
 * Pure CSS + vector SVG decorative background layer tailored to each theme.
 * Pointer-events disabled and kept subtle so quiz text always stays effortless to read.
 */
export function ThemeBackdrop() {
  const { effectiveTheme } = useTheme();

  if (effectiveTheme === 'classic') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, #CBD2DB 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
      </div>
    );
  }

  if (effectiveTheme === 'gita') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute -top-32 left-1/2 h-[520px] w-[760px] -translate-x-1/2 rounded-full opacity-55 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(217,119,6,0.20) 0%, rgba(31,58,82,0.08) 55%, transparent 75%)',
          }}
        />
        <svg
          className="absolute -bottom-24 -right-24 h-80 w-80 text-[#9A5418] opacity-[0.07]"
          viewBox="0 0 200 200"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        >
          <circle cx="100" cy="100" r="88" />
          <circle cx="100" cy="100" r="64" />
          <circle cx="100" cy="100" r="36" />
          {Array.from({ length: 12 }).map((_, i) => (
            <ellipse
              key={i}
              cx="100"
              cy="40"
              rx="13"
              ry="34"
              transform={`rotate(${i * 30} 100 100)`}
            />
          ))}
        </svg>
        <svg
          className="absolute -top-20 -left-20 h-64 w-64 text-[#1F3A52] opacity-[0.06]"
          viewBox="0 0 200 200"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        >
          <circle cx="100" cy="100" r="80" strokeDasharray="4 6" />
          {Array.from({ length: 8 }).map((_, i) => (
            <ellipse
              key={i}
              cx="100"
              cy="48"
              rx="14"
              ry="32"
              transform={`rotate(${i * 45} 100 100)`}
            />
          ))}
        </svg>
      </div>
    );
  }

  if (effectiveTheme === 'rathYatra') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute -top-28 left-1/2 h-[420px] w-[820px] -translate-x-1/2 rounded-full opacity-50 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(200,138,4,0.22) 0%, rgba(168,36,36,0.12) 55%, transparent 75%)',
          }}
        />
        <svg
          className="absolute -bottom-28 -right-24 h-88 w-88 text-[#A82424] opacity-[0.075] animate-[spin_90s_linear_infinite]"
          viewBox="0 0 200 200"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="100" cy="100" r="86" />
          <circle cx="100" cy="100" r="76" strokeWidth="1" />
          <circle cx="100" cy="100" r="18" />
          {Array.from({ length: 16 }).map((_, i) => (
            <line
              key={i}
              x1="100"
              y1="24"
              x2="100"
              y2="82"
              transform={`rotate(${i * 22.5} 100 100)`}
            />
          ))}
        </svg>
        <svg
          className="absolute top-16 left-6 h-40 w-40 text-[#C88A04] opacity-[0.09]"
          viewBox="0 0 120 120"
          fill="currentColor"
        >
          <path d="M18 10 v100 h4 v-56 l52 -18 l-52 -18 v-8 z" />
        </svg>
      </div>
    );
  }

  if (effectiveTheme === 'janmashtami') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute -top-36 left-1/4 h-[520px] w-[520px] rounded-full opacity-35 blur-3xl"
          style={{ background: 'radial-gradient(circle, #38BDF8 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-32 right-1/4 h-[460px] w-[460px] rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #EAB308 0%, transparent 70%)' }}
        />
        <svg className="absolute inset-0 h-full w-full opacity-70" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice">
          {[
            [90, 80, 1.5], [210, 140, 1], [340, 60, 1.8], [480, 110, 1.1],
            [620, 75, 1.6], [760, 120, 1.2], [890, 70, 1.7], [150, 260, 1.2],
            [830, 290, 1.5], [120, 480, 1.4], [910, 520, 1.6], [300, 620, 1.1],
            [700, 610, 1.3], [520, 560, 1.0],
          ].map(([cx, cy, r], idx) => (
            <circle key={idx} cx={cx} cy={cy} r={r} fill="#FDE68A" opacity="0.6" />
          ))}
        </svg>
        <svg
          className="absolute top-20 right-10 h-24 w-24 text-[#FDE68A] opacity-[0.18]"
          viewBox="0 0 100 100"
          fill="currentColor"
        >
          <path d="M68 18A34 34 0 1 0 82 72A26 26 0 1 1 68 18Z" />
        </svg>
      </div>
    );
  }

  if (effectiveTheme === 'kartik') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute -top-24 right-1/4 h-[460px] w-[520px] rounded-full opacity-35 blur-3xl"
          style={{ background: 'radial-gradient(circle, #F59E0B 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-32 left-1/4 h-[460px] w-[520px] rounded-full opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(circle, #FB7185 0%, transparent 70%)' }}
        />
        <svg
          className="absolute bottom-8 left-8 h-20 w-20 text-[#FBBF24] opacity-[0.2]"
          viewBox="0 0 80 80"
          fill="currentColor"
        >
          <path d="M40 12c6 10 10 15 10 21a10 10 0 1 1-20 0c0-6 4-11 10-21z" />
          <path d="M14 48h52c-2 14-14 22-26 22S16 62 14 48z" opacity="0.85" />
        </svg>
        <svg
          className="absolute bottom-8 right-8 h-20 w-20 text-[#FBBF24] opacity-[0.2]"
          viewBox="0 0 80 80"
          fill="currentColor"
        >
          <path d="M40 12c6 10 10 15 10 21a10 10 0 1 1-20 0c0-6 4-11 10-21z" />
          <path d="M14 48h52c-2 14-14 22-26 22S16 62 14 48z" opacity="0.85" />
        </svg>
      </div>
    );
  }

  if (effectiveTheme === 'neoYouth') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        {/* Bold comic halftone dots */}
        <div
          className="absolute inset-0 opacity-35"
          style={{
            backgroundImage: 'radial-gradient(#111827 1.15px, transparent 1.15px)',
            backgroundSize: '22px 22px',
          }}
        />
        {/* Chunky geometric stickers */}
        <div className="absolute -left-8 top-28 h-24 w-24 rotate-12 rounded-2xl border-2 border-[#111827] bg-[#FDE047] shadow-[4px_4px_0_#111827] opacity-85 hidden sm:block" />
        <div className="absolute -right-6 bottom-24 h-28 w-28 -rotate-12 rounded-full border-2 border-[#111827] bg-[#93C5FD] shadow-[4px_4px_0_#111827] opacity-85 hidden sm:block" />
        <div className="absolute right-16 top-24 h-10 w-10 rotate-45 border-2 border-[#111827] bg-[#FCA5A5] shadow-[3px_3px_0_#111827] opacity-90 hidden md:block" />
      </div>
    );
  }

  if (effectiveTheme === 'royalGlass') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div
          className="absolute -top-32 -left-24 h-[520px] w-[520px] rounded-full opacity-55 blur-3xl"
          style={{ background: 'radial-gradient(circle, #A78BFA 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-1/3 -right-24 h-[480px] w-[480px] rounded-full opacity-45 blur-3xl"
          style={{ background: 'radial-gradient(circle, #F472B6 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-36 left-1/3 h-[500px] w-[500px] rounded-full opacity-50 blur-3xl"
          style={{ background: 'radial-gradient(circle, #38BDF8 0%, transparent 70%)' }}
        />
      </div>
    );
  }

  if (effectiveTheme === 'templeGold') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="fixed inset-3 rounded-sm border border-[#B8860B]/30 hidden sm:block" />
        <div
          className="absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 0%, rgba(184,134,11,0.20), transparent 55%)',
          }}
        />
        <svg
          className="absolute -bottom-24 -right-24 h-88 w-88 text-[#14453D] opacity-[0.07]"
          viewBox="0 0 200 200"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
        >
          <circle cx="100" cy="100" r="90" />
          <circle cx="100" cy="100" r="76" strokeDasharray="6 4" />
          <circle cx="100" cy="100" r="54" />
          <circle cx="100" cy="100" r="24" />
          {Array.from({ length: 12 }).map((_, i) => (
            <path
              key={i}
              d="M100 10 L106 30 L100 46 L94 30 Z"
              transform={`rotate(${i * 30} 100 100)`}
            />
          ))}
        </svg>
        <svg
          className="absolute -top-24 -left-24 h-72 w-72 text-[#B8860B] opacity-[0.09]"
          viewBox="0 0 200 200"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
        >
          <circle cx="100" cy="100" r="85" />
          <circle cx="100" cy="100" r="60" />
          {Array.from({ length: 8 }).map((_, i) => (
            <rect
              key={i}
              x="92"
              y="18"
              width="16"
              height="32"
              transform={`rotate(${i * 45} 100 100)`}
            />
          ))}
        </svg>
      </div>
    );
  }

  if (effectiveTheme === 'lotusIvory') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="fixed inset-3 rounded-md border border-[#C48B7B]/30 hidden sm:block" />
        <div
          className="absolute -top-28 left-1/2 h-[480px] w-[760px] -translate-x-1/2 rounded-full opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(196,139,123,0.28) 0%, rgba(104,35,57,0.06) 60%, transparent 80%)',
          }}
        />
        <svg
          className="absolute -bottom-24 -left-20 h-88 w-88 text-[#682339] opacity-[0.065]"
          viewBox="0 0 200 200"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
        >
          {Array.from({ length: 16 }).map((_, i) => (
            <ellipse
              key={i}
              cx="100"
              cy="46"
              rx="14"
              ry="38"
              transform={`rotate(${i * 22.5} 100 100)`}
            />
          ))}
          <circle cx="100" cy="100" r="22" />
        </svg>
        <svg
          className="absolute -top-24 -right-24 h-72 w-72 text-[#C48B7B] opacity-[0.1]"
          viewBox="0 0 200 200"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <ellipse
              key={i}
              cx="100"
              cy="48"
              rx="12"
              ry="32"
              transform={`rotate(${i * 30} 100 100)`}
            />
          ))}
        </svg>
      </div>
    );
  }

  if (effectiveTheme === 'indigoVeda') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="fixed inset-3 rounded-sm border border-[#DFB15B]/25 hidden sm:block" />
        <div
          className="absolute -top-36 left-1/2 h-[540px] w-[780px] -translate-x-1/2 rounded-full opacity-30 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(223,177,91,0.35) 0%, transparent 70%)',
          }}
        />
        <svg
          className="absolute -bottom-28 -right-28 h-96 w-96 text-[#DFB15B] opacity-[0.1]"
          viewBox="0 0 200 200"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        >
          <circle cx="100" cy="100" r="90" />
          <circle cx="100" cy="100" r="74" strokeDasharray="3 5" />
          <circle cx="100" cy="100" r="46" />
          {Array.from({ length: 16 }).map((_, i) => (
            <path
              key={i}
              d="M100 16 L107 46 L100 58 L93 46 Z"
              transform={`rotate(${i * 22.5} 100 100)`}
            />
          ))}
        </svg>
        <svg className="absolute inset-0 h-full w-full opacity-55" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice">
          {[
            [110, 90, 1.4], [240, 160, 1.0], [410, 75, 1.5], [610, 120, 1.2],
            [790, 80, 1.6], [900, 190, 1.1], [150, 420, 1.3], [860, 470, 1.4],
          ].map(([cx, cy, r], idx) => (
            <circle key={idx} cx={cx} cy={cy} r={r} fill="#DFB15B" opacity="0.55" />
          ))}
        </svg>
      </div>
    );
  }

  // mandalaArt — Vedic Manuscript
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Subtle architectural frame around entire viewport */}
      <div className="fixed inset-3 rounded-sm border border-[#B08328]/25 hidden sm:block" />
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 0%, rgba(176,131,40,0.22), transparent 55%)',
        }}
      />
      <svg
        className="absolute -bottom-28 -left-28 h-88 w-88 text-[#6B1D2A] opacity-[0.06]"
        viewBox="0 0 200 200"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      >
        <circle cx="100" cy="100" r="88" />
        <circle cx="100" cy="100" r="72" strokeDasharray="3 4" />
        <circle cx="100" cy="100" r="46" />
        {Array.from({ length: 16 }).map((_, i) => (
          <path
            key={i}
            d="M100 18 L108 50 L100 62 L92 50 Z"
            transform={`rotate(${i * 22.5} 100 100)`}
          />
        ))}
      </svg>
      <svg
        className="absolute -top-24 -right-24 h-80 w-80 text-[#B08328] opacity-[0.08]"
        viewBox="0 0 200 200"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      >
        <circle cx="100" cy="100" r="88" />
        <circle cx="100" cy="100" r="64" />
        {Array.from({ length: 12 }).map((_, i) => (
          <ellipse
            key={i}
            cx="100"
            cy="42"
            rx="11"
            ry="32"
            transform={`rotate(${i * 30} 100 100)`}
          />
        ))}
      </svg>
    </div>
  );
}

/** Decorative horizontal top ribbon rendered inside AppHeader for themed modes */
export function ThemeHeaderRibbon() {
  const { effectiveTheme } = useTheme();

  if (effectiveTheme === 'rathYatra') {
    return (
      <div
        aria-hidden="true"
        className="h-1.5 w-full"
        style={{
          background:
            'repeating-linear-gradient(90deg, #A82424 0px, #A82424 24px, #D99B06 24px, #D99B06 48px, #1F2937 48px, #1F2937 56px)',
        }}
      />
    );
  }

  if (effectiveTheme === 'gita') {
    return (
      <div
        aria-hidden="true"
        className="h-1 w-full"
        style={{
          background:
            'linear-gradient(90deg, #1F3A52 0%, #9A5418 40%, #D97706 60%, #1F3A52 100%)',
        }}
      />
    );
  }

  if (effectiveTheme === 'janmashtami') {
    return (
      <div
        aria-hidden="true"
        className="h-0.5 w-full"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, #38BDF8 35%, #FACC15 55%, #38BDF8 75%, transparent 100%)',
        }}
      />
    );
  }

  if (effectiveTheme === 'kartik') {
    return (
      <div
        aria-hidden="true"
        className="h-0.5 w-full"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, #FB7185 30%, #F59E0B 50%, #FB7185 70%, transparent 100%)',
        }}
      />
    );
  }

  if (effectiveTheme === 'neoYouth') {
    return (
      <div
        aria-hidden="true"
        className="h-1.5 w-full border-b-2 border-[#111827]"
        style={{
          background:
            'repeating-linear-gradient(90deg, #2563EB 0px, #2563EB 32px, #FDE047 32px, #FDE047 64px, #F87171 64px, #F87171 96px)',
        }}
      />
    );
  }

  if (effectiveTheme === 'royalGlass') {
    return (
      <div
        aria-hidden="true"
        className="h-1 w-full"
        style={{
          background:
            'linear-gradient(90deg, #6D28D9 0%, #EC4899 50%, #38BDF8 100%)',
        }}
      />
    );
  }

  if (effectiveTheme === 'mandalaArt') {
    return (
      <div
        aria-hidden="true"
        className="h-1.5 w-full"
        style={{
          background:
            'linear-gradient(90deg, #6B1D2A 0%, #B08328 25%, #6B1D2A 50%, #B08328 75%, #6B1D2A 100%)',
        }}
      />
    );
  }

  if (effectiveTheme === 'templeGold') {
    return (
      <div
        aria-hidden="true"
        className="h-1.5 w-full"
        style={{
          background:
            'linear-gradient(90deg, #14453D 0%, #B8860B 30%, #D4AF37 50%, #B8860B 70%, #14453D 100%)',
        }}
      />
    );
  }

  if (effectiveTheme === 'lotusIvory') {
    return (
      <div
        aria-hidden="true"
        className="h-1 w-full"
        style={{
          background:
            'linear-gradient(90deg, #682339 0%, #C48B7B 35%, #F2D2CA 50%, #C48B7B 65%, #682339 100%)',
        }}
      />
    );
  }

  if (effectiveTheme === 'indigoVeda') {
    return (
      <div
        aria-hidden="true"
        className="h-1 w-full"
        style={{
          background:
            'linear-gradient(90deg, #0E1729 0%, #DFB15B 50%, #0E1729 100%)',
        }}
      />
    );
  }

  return null;
}

/** Ornamental divider tailored to the active theme */
export function ThemeDivider({ className = '' }: { className?: string }) {
  const { effectiveTheme } = useTheme();

  if (effectiveTheme === 'classic') {
    return <div aria-hidden="true" className={`h-px w-full bg-border ${className}`} />;
  }

  if (effectiveTheme === 'neoYouth') {
    return (
      <div aria-hidden="true" className={`flex items-center gap-2 ${className}`}>
        <span className="h-[3px] flex-1 bg-[#111827]" />
        <span className="inline-block h-3 w-3 rotate-45 border-2 border-[#111827] bg-[#FDE047]" />
        <span className="h-[3px] flex-1 bg-[#111827]" />
      </div>
    );
  }

  const symbol =
    effectiveTheme === 'gita'
      ? '✦'
      : effectiveTheme === 'rathYatra'
        ? '✺'
        : effectiveTheme === 'janmashtami'
          ? '✧'
          : effectiveTheme === 'royalGlass'
            ? '◈'
            : effectiveTheme === 'mandalaArt' || effectiveTheme === 'indigoVeda'
              ? '◆'
              : effectiveTheme === 'templeGold'
                ? '❖'
                : effectiveTheme === 'lotusIvory'
                  ? '❀'
                  : '❋';

  return (
    <div aria-hidden="true" className={`flex items-center gap-3 ${className}`}>
      <span className="h-px flex-1 bg-border-strong/80" />
      <span className="text-xs text-accent">{symbol}</span>
      <span className="h-px flex-1 bg-border-strong/80" />
    </div>
  );
}

/** Ornate corner HTML/SVG elements rendered inside main quiz & about cards */
export function ThemeCardCorners() {
  const { effectiveTheme } = useTheme();

  if (
    effectiveTheme === 'mandalaArt' ||
    effectiveTheme === 'templeGold' ||
    effectiveTheme === 'lotusIvory' ||
    effectiveTheme === 'indigoVeda'
  ) {
    const cornerColor =
      effectiveTheme === 'templeGold'
        ? 'border-[#B8860B]'
        : effectiveTheme === 'lotusIvory'
          ? 'border-[#C48B7B]'
          : effectiveTheme === 'indigoVeda'
            ? 'border-[#DFB15B]'
            : 'border-[#B08328]';
    return (
      <>
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1.5 left-1.5 h-5 w-5 border-t-2 border-l-2 ${cornerColor}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1.5 right-1.5 h-5 w-5 border-t-2 border-r-2 ${cornerColor}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-1.5 left-1.5 h-5 w-5 border-b-2 border-l-2 ${cornerColor}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-1.5 right-1.5 h-5 w-5 border-b-2 border-r-2 ${cornerColor}`}
        />
      </>
    );
  }

  if (effectiveTheme === 'neoYouth') {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-3 right-5 -rotate-2 rounded-md border-2 border-[#111827] bg-[#FDE047] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#111827] shadow-[2px_2px_0_#111827]"
      >
        Daily Challenge
      </span>
    );
  }

  if (effectiveTheme === 'royalGlass') {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent opacity-90"
      />
    );
  }

  return null;
}

/** Displays the active theme's festival artwork banner above the hero title */
export function ThemeHeroBanner({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { themeMeta, effectiveGreeting } = useTheme();
  if (!themeMeta.bannerImage) return null;

  return (
    <div
      className={`theme-card mb-6 overflow-hidden border p-0 ${
        compact ? 'h-32 sm:h-40' : 'h-36 sm:h-48'
      }`}
    >
      <div className="relative h-full w-full">
        <img
          src={themeMeta.bannerImage}
          alt={`${themeMeta.name} artwork`}
          className="h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              themeMeta.mode === 'dark'
                ? 'linear-gradient(to top, rgba(9,19,38,0.55) 0%, transparent 55%)'
                : 'linear-gradient(to top, rgba(0,0,0,0.22) 0%, transparent 50%)',
          }}
        />
        {effectiveGreeting && (
          <span
            className="absolute bottom-3 left-3 inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold shadow-sm backdrop-blur-md"
            style={{
              backgroundColor:
                themeMeta.mode === 'dark'
                  ? 'rgba(15, 29, 54, 0.78)'
                  : 'rgba(255, 255, 255, 0.88)',
              color: themeMeta.mode === 'dark' ? '#FDE68A' : themeMeta.swatches[2],
            }}
          >
            {effectiveGreeting}
          </span>
        )}
      </div>
    </div>
  );
}
