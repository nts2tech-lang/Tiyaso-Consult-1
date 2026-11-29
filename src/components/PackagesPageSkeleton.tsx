/**
 * Custom branded, layout-matched skeletons for PackagesPage:
 * - PackagesCatalogSkeleton: mirrors the category editorial band, 3-tier package cards
 *   (with highlighted recommended center tier), and side-by-side comparison matrix.
 * - PackagesPageSkeleton: full-page route Suspense fallback mirroring the deep navy
 *   executive hero, sticky 4-category tab bar, and catalog grid with zero CLS.
 */

export function PackagesCatalogSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading consulting packages catalog"
      className="space-y-8"
    >
      {/* Category Editorial Header Band Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7">
        <div className="lg:col-span-8 space-y-3">
          <div className="flex items-center gap-2">
            <div className="h-3 w-8 rounded tiyaso-shimmer-gold" />
            <div className="h-3 w-32 rounded tiyaso-shimmer-gold" />
          </div>
          <div className="h-7 sm:h-8 w-3/4 max-w-md rounded-lg tiyaso-shimmer" />
          <div className="h-4 w-2/3 max-w-sm rounded tiyaso-shimmer" />
          <div className="space-y-2 pt-0.5">
            <div className="h-3.5 w-full max-w-2xl rounded tiyaso-shimmer" />
            <div className="h-3.5 w-5/6 max-w-xl rounded tiyaso-shimmer" />
          </div>
          <div className="pt-1.5">
            <div className="h-4 w-56 rounded tiyaso-shimmer-gold" />
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 aspect-[16/10] bg-slate-100 dark:bg-slate-900 relative">
            <div className="w-full h-full tiyaso-shimmer" />
          </div>
        </div>
      </div>

      {/* 3-Tier Package Cards Grid Skeleton (Starter / Recommended Growth / Premium) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
        {[0, 1, 2].map((idx) => {
          const isFeatured = idx === 1;
          return (
            <div
              key={idx}
              className={`relative rounded-2xl bg-white dark:bg-[#0F1B33] border overflow-hidden flex flex-col justify-between ${
                isFeatured
                  ? 'border-[#C8921F]/70 shadow-lg ring-1 ring-[#C8921F]/20'
                  : 'border-slate-200 dark:border-slate-800 shadow-sm'
              }`}
            >
              {/* Branded Top Accent Bar */}
              <div
                className={
                  isFeatured
                    ? 'h-1.5 w-full bg-gradient-to-r from-[#C8921F] via-[#E8BA4C] to-[#C8921F]'
                    : 'h-1 w-full bg-[#0B2559]/15 dark:bg-slate-700/60'
                }
              />

              <div className="p-6 flex-1 flex flex-col space-y-5">
                {/* Category label & optional badge */}
                <div className="flex items-center justify-between gap-2">
                  <div className="h-3 w-24 rounded tiyaso-shimmer-gold" />
                  {isFeatured ? (
                    <div className="h-6 w-24 rounded-full tiyaso-shimmer-gold" />
                  ) : (
                    <div className="h-5 w-16 rounded-full tiyaso-shimmer" />
                  )}
                </div>

                {/* Package Title & Subtitle */}
                <div className="space-y-2">
                  <div className="h-6 w-4/5 rounded-md tiyaso-shimmer" />
                  <div className="h-3.5 w-3/5 rounded tiyaso-shimmer" />
                </div>

                {/* Price Block */}
                <div className="py-4 border-y border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="h-7 w-40 rounded-md tiyaso-shimmer" />
                  <div className="h-3 w-48 rounded tiyaso-shimmer" />
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <div className="h-3.5 w-full rounded tiyaso-shimmer" />
                  <div className="h-3.5 w-11/12 rounded tiyaso-shimmer" />
                </div>

                {/* Deliverables List */}
                <div className="space-y-2.5 pt-1 flex-1">
                  <div className="h-3 w-28 rounded tiyaso-shimmer" />
                  {[0, 1, 2, 3, 4, 5].map((itemIdx) => (
                    <div key={itemIdx} className="flex items-center gap-2.5">
                      <div className="w-4 h-4 rounded-full shrink-0 tiyaso-shimmer-gold" />
                      <div
                        className="h-3.5 rounded tiyaso-shimmer"
                        style={{ width: `${72 + ((itemIdx * 7 + idx * 5) % 24)}%` }}
                      />
                    </div>
                  ))}
                </div>

                {/* Footer CTA Buttons */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <div
                    className={`h-11 w-full rounded-xl ${
                      isFeatured ? 'tiyaso-shimmer-gold' : 'tiyaso-shimmer'
                    }`}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <div className="h-9 rounded-lg tiyaso-shimmer" />
                    <div className="h-9 rounded-lg tiyaso-shimmer" />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Comparison Matrix Preview Band Skeleton */}
      <div className="rounded-2xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-3 w-36 rounded tiyaso-shimmer-gold" />
            <div className="h-5 w-64 rounded tiyaso-shimmer" />
          </div>
          <div className="h-8 w-28 rounded-lg tiyaso-shimmer hidden sm:block" />
        </div>
        <div className="space-y-2.5 pt-2">
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className="grid grid-cols-4 gap-4 py-2.5 border-t border-slate-100 dark:border-slate-800"
            >
              <div className="h-3.5 w-3/4 rounded tiyaso-shimmer" />
              <div className="h-3.5 w-12 mx-auto rounded tiyaso-shimmer" />
              <div className="h-3.5 w-12 mx-auto rounded tiyaso-shimmer-gold" />
              <div className="h-3.5 w-12 mx-auto rounded tiyaso-shimmer" />
            </div>
          ))}
        </div>
      </div>

      <span className="sr-only">Loading TiyaSo consulting packages...</span>
    </div>
  );
}

export function PackagesPageSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Consulting Packages"
      className="bg-slate-50 dark:bg-[#081021] min-h-screen pb-16"
    >
      {/* Branded Deep Navy Executive Hero Skeleton */}
      <section className="bg-[#061229] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-7 sm:py-9 lg:py-11">
          {/* Breadcrumbs Placeholder */}
          <div className="flex items-center gap-2">
            <div className="h-3 w-12 rounded tiyaso-shimmer-navy" />
            <div className="h-3 w-2 rounded tiyaso-shimmer-navy" />
            <div className="h-3 w-16 rounded tiyaso-shimmer-gold" />
          </div>

          <div className="mt-3.5 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 space-y-3.5">
              <div className="h-3.5 w-28 rounded tiyaso-shimmer-gold" />
              <div className="h-9 sm:h-11 w-4/5 max-w-xl rounded-lg tiyaso-shimmer-navy" />
              <div className="space-y-2 max-w-2xl">
                <div className="h-4 w-full rounded tiyaso-shimmer-navy" />
                <div className="h-4 w-4/5 rounded tiyaso-shimmer-navy" />
              </div>
              <div className="h-3.5 w-72 rounded tiyaso-shimmer-gold" />
            </div>

            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-end gap-2.5">
              <div className="h-[46px] w-full sm:w-52 rounded-xl tiyaso-shimmer-gold" />
              <div className="h-3.5 w-48 rounded tiyaso-shimmer-navy" />
            </div>
          </div>
        </div>
      </section>

      {/* Sticky 4-Category Navigation Bar Skeleton */}
      <div className="sticky top-14 lg:top-16 z-30 bg-white/95 dark:bg-[#0B1528]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="h-10 w-36 rounded-xl bg-[#0B2559]/90 dark:bg-[#C8921F]/80 shrink-0" />
            <div className="h-10 w-32 rounded-xl tiyaso-shimmer shrink-0" />
            <div className="h-10 w-40 rounded-xl tiyaso-shimmer shrink-0" />
            <div className="h-10 w-36 rounded-xl tiyaso-shimmer shrink-0" />
          </div>
          <div className="h-9 w-40 rounded-xl tiyaso-shimmer shrink-0 hidden md:block" />
        </div>
      </div>

      {/* Main Catalog Area Skeleton */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        <PackagesCatalogSkeleton />
      </div>
    </div>
  );
}
