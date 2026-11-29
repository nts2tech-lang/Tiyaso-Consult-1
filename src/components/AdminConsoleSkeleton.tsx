/**
 * Zero-CLS layout-matched skeleton shown while the lazy AdminDashboardPage chunk loads.
 */
export function AdminConsoleSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Administrative Console"
      className="bg-slate-50 dark:bg-[#081021] min-h-screen"
    >
      {/* Top Bar Placeholder */}
      <div className="bg-[#061229] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-3 w-40 rounded bg-white/15 animate-pulse" />
            <div className="h-6 w-64 rounded bg-white/20 animate-pulse" />
          </div>
          <div className="h-9 w-28 rounded-lg bg-white/15 animate-pulse" />
        </div>
      </div>

      {/* Main Layout Skeleton */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <aside className="lg:col-span-3 space-y-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-11 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 animate-pulse"
              />
            ))}
          </aside>
          <div className="lg:col-span-9 space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-24 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 animate-pulse"
                />
              ))}
            </div>
            <div className="h-64 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 animate-pulse" />
          </div>
        </div>
        <span className="sr-only">Loading Administrative Console...</span>
      </div>
    </div>
  );
}
