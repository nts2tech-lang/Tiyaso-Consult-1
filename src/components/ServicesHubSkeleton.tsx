/**
 * Custom branded, layout-matched skeletons for ServicesHubPage:
 * - ServicesDirectorySkeleton: mirrors the 4 direct vertical cards, filter & search bar,
 *   and 3-column consulting services directory grid.
 * - ServicesHubSkeleton: full-page route Suspense fallback mirroring the deep navy hero
 *   and directory layout with zero CLS.
 */

export function ServicesDirectorySkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading consulting services directory"
      className="space-y-6"
    >
      {/* 4 Direct Vertical Summary Cards Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-7 sm:mb-12">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="p-3.5 sm:p-5 rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3 sm:gap-4"
          >
            <div className="space-y-2">
              <div className="h-3 w-24 rounded tiyaso-shimmer-gold" />
              <div className="h-5 w-3/4 rounded tiyaso-shimmer" />
              <div className="space-y-1.5 pt-0.5">
                <div className="h-3 w-full rounded tiyaso-shimmer" />
                <div className="h-3 w-4/5 rounded tiyaso-shimmer" />
              </div>
            </div>
            <div className="h-3.5 w-28 rounded tiyaso-shimmer-gold" />
          </div>
        ))}
      </div>

      {/* Filter Tabs & Search Bar Skeleton */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4 pb-5 sm:pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl sm:rounded-lg overflow-hidden">
          <div className="h-8 w-20 rounded-lg sm:rounded-md bg-white dark:bg-[#162747] shadow-sm shrink-0" />
          <div className="h-8 w-28 rounded-lg sm:rounded-md tiyaso-shimmer shrink-0" />
          <div className="h-8 w-28 rounded-lg sm:rounded-md tiyaso-shimmer shrink-0" />
          <div className="h-8 w-28 rounded-lg sm:rounded-md tiyaso-shimmer shrink-0 hidden sm:block" />
          <div className="h-8 w-24 rounded-lg sm:rounded-md tiyaso-shimmer shrink-0 hidden md:block" />
        </div>

        <div className="h-11 sm:h-10 w-full lg:w-80 rounded-xl sm:rounded-lg bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-700 p-2.5 flex items-center gap-2">
          <div className="w-4 h-4 rounded-full tiyaso-shimmer shrink-0" />
          <div className="h-3.5 w-44 rounded tiyaso-shimmer" />
        </div>
      </div>

      {/* 3-Column Service Cards Grid Skeleton */}
      <div className="mt-5 sm:mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <div
            key={idx}
            className="p-4 sm:p-5 rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3.5 sm:gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-3 w-7 rounded tiyaso-shimmer-gold" />
                <div className="h-3 w-32 rounded tiyaso-shimmer" />
              </div>
              <div className="h-5 w-4/5 rounded tiyaso-shimmer" />
              <div className="space-y-1.5 pt-0.5">
                <div className="h-3 w-full rounded tiyaso-shimmer" />
                <div className="h-3 w-5/6 rounded tiyaso-shimmer" />
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="h-4 w-28 rounded tiyaso-shimmer" />
              <div className="h-7 sm:h-4 w-28 rounded-lg sm:rounded tiyaso-shimmer-gold" />
            </div>
          </div>
        ))}
      </div>

      <span className="sr-only">Loading TiyaSo consulting services directory...</span>
    </div>
  );
}

export function ServicesHubSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Consulting Services Hub"
      className="bg-slate-50 dark:bg-[#081021] min-h-screen"
    >
      {/* Branded Deep Navy Hero Skeleton */}
      <section className="bg-[#061229] text-white py-8 sm:py-14 lg:py-18 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3 sm:space-y-4">
          <div className="flex items-center gap-2">
            <div className="h-3 w-12 rounded tiyaso-shimmer-navy" />
            <div className="h-3 w-2 rounded tiyaso-shimmer-navy" />
            <div className="h-3 w-20 rounded tiyaso-shimmer-gold" />
          </div>
          <div className="h-3.5 w-36 rounded tiyaso-shimmer-gold" />
          <div className="space-y-2 max-w-3xl">
            <div className="h-8 sm:h-11 w-full max-w-2xl rounded-lg tiyaso-shimmer-navy" />
            <div className="h-8 sm:h-11 w-2/3 max-w-lg rounded-lg tiyaso-shimmer-navy" />
          </div>
          <div className="space-y-2 max-w-2xl pt-0.5">
            <div className="h-4 w-full rounded tiyaso-shimmer-navy" />
            <div className="h-4 w-4/5 rounded tiyaso-shimmer-navy" />
          </div>
        </div>
      </section>

      {/* Main Directory Skeleton */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12">
        <ServicesDirectorySkeleton />
      </section>
    </div>
  );
}
