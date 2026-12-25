/**
 * Shimmer skeleton placeholders for smooth handoff from loading -> real content.
 */
export function SkeletonBlock({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer rounded-lg bg-surface-muted ${className}`}
    />
  );
}

export function QuizLoadingSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading today's quiz">
      <div className="space-y-2.5">
        <SkeletonBlock className="h-3.5 w-44 rounded-full" />
        <SkeletonBlock className="h-9 w-64 max-w-full" />
        <SkeletonBlock className="h-4 w-full max-w-md" />
      </div>
      <div className="theme-card rounded-2xl border p-5 sm:p-8 space-y-5">
        <div className="space-y-2">
          <SkeletonBlock className="h-3.5 w-20" />
          <SkeletonBlock className="h-10 w-full" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <SkeletonBlock className="h-3.5 w-12" />
            <SkeletonBlock className="h-10 w-full" />
          </div>
          <div className="space-y-2">
            <SkeletonBlock className="h-3.5 w-16" />
            <SkeletonBlock className="h-10 w-full" />
          </div>
        </div>
        <div className="space-y-2">
          <SkeletonBlock className="h-3.5 w-28" />
          <SkeletonBlock className="h-10 w-full" />
        </div>
        <div className="flex items-center justify-between border-t border-border pt-5">
          <SkeletonBlock className="h-3.5 w-48" />
          <SkeletonBlock className="h-11 w-36 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function AdminLoadingSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading dashboard data">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="theme-card rounded-xl border p-5 space-y-3">
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="h-7 w-16" />
            <SkeletonBlock className="h-3 w-28" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="theme-card rounded-xl border p-5 space-y-3">
            <SkeletonBlock className="h-4 w-40" />
            <SkeletonBlock className="h-12 w-full" />
            <SkeletonBlock className="h-12 w-full" />
          </div>
        ))}
      </div>
      <div className="theme-card rounded-xl border p-5 space-y-3">
        <SkeletonBlock className="h-5 w-44" />
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonBlock key={i} className="h-11 w-full" />
        ))}
      </div>
    </div>
  );
}

export function AuthCheckSkeleton() {
  return (
    <div
      className="min-h-screen flex items-center justify-center px-4"
      role="status"
      aria-label="Checking administrator session"
    >
      <div className="theme-card w-full max-w-md rounded-2xl border p-7 space-y-4">
        <SkeletonBlock className="h-3 w-28 rounded-full" />
        <SkeletonBlock className="h-7 w-44" />
        <SkeletonBlock className="h-4 w-full" />
        <SkeletonBlock className="h-10 w-full mt-2" />
        <SkeletonBlock className="h-10 w-full" />
        <SkeletonBlock className="h-11 w-full rounded-xl" />
      </div>
    </div>
  );
}
