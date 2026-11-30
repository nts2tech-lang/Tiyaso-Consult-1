/**
 * Branded, exact-geometry content skeleton loaders for dynamic HomePage sections.
 * Every skeleton mirrors the live component's responsive spacing, border rhythm,
 * and surface contrast (light + dark mode) to prevent Cumulative Layout Shift (CLS)
 * while chunks or Firestore collections hydrate.
 */

export interface TestimonialCarouselSkeletonProps {
  /** Mirrors the interactive 4-vertical filter bar rendered on HomePage. */
  showVerticalFilter?: boolean;
}

export function TestimonialCarouselSkeleton({
  showVerticalFilter = false,
}: TestimonialCarouselSkeletonProps) {
  return (
    <section
      role="status"
      aria-live="polite"
      aria-label="Loading client testimonials"
      data-testid="testimonial-carousel-skeleton"
      className="bg-white dark:bg-[#0B1528] border-y border-slate-200 dark:border-slate-800 py-10 sm:py-16 lg:py-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {/* Section Header + Counter & Navigation Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6">
          <div className="max-w-2xl w-full space-y-2">
            <div className="h-3.5 w-40 rounded tiyaso-shimmer-gold" />
            <div className="h-7 sm:h-9 lg:h-10 w-11/12 max-w-xl rounded-lg tiyaso-shimmer" />
            <div className="h-7 sm:h-9 lg:h-10 w-2/3 max-w-md rounded-lg tiyaso-shimmer" />
          </div>

          <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
            <div className="h-4 w-14 rounded tiyaso-shimmer" />
            <div className="flex items-center gap-2">
              <div className="w-11 h-11 sm:w-10 sm:h-10 rounded-xl sm:rounded-lg border border-slate-200 dark:border-slate-700 tiyaso-shimmer" />
              <div className="w-11 h-11 sm:w-10 sm:h-10 rounded-xl sm:rounded-lg border border-slate-200 dark:border-slate-700 tiyaso-shimmer" />
              <div className="w-11 h-11 sm:w-10 sm:h-10 rounded-xl sm:rounded-lg bg-[#0B2559]/85 dark:bg-[#C8921F]/75" />
            </div>
          </div>
        </div>

        {/* Optional 4-Vertical Filter Bar */}
        {showVerticalFilter && (
          <div className="flex overflow-hidden gap-1.5 p-1 bg-slate-100 dark:bg-[#0F1B33] rounded-xl sm:rounded-lg border border-slate-200/80 dark:border-slate-800">
            <div className="h-10 sm:h-8 w-28 rounded-lg sm:rounded-md bg-white dark:bg-[#162747] shadow-xs shrink-0" />
            <div className="h-10 sm:h-8 w-32 rounded-lg sm:rounded-md tiyaso-shimmer shrink-0" />
            <div className="h-10 sm:h-8 w-28 rounded-lg sm:rounded-md tiyaso-shimmer shrink-0" />
            <div className="h-10 sm:h-8 w-36 rounded-lg sm:rounded-md tiyaso-shimmer shrink-0 hidden sm:block" />
            <div className="h-10 sm:h-8 w-28 rounded-lg sm:rounded-md tiyaso-shimmer shrink-0 hidden md:block" />
          </div>
        )}

        {/* Featured 12-Column Testimonial Stage */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F1B33]">
          {/* Auto-play Progress Track Placeholder */}
          <div
            aria-hidden="true"
            className="h-[3px] w-full bg-slate-200/80 dark:bg-slate-800"
          />

          <div className="w-full grid grid-cols-1 lg:grid-cols-12">
            {/* Left Quantitative Proof Column (Deep Navy) */}
            <div className="lg:col-span-4 bg-[#061229] dark:bg-[#081021] p-5 sm:p-8 lg:p-9 min-h-[220px] sm:min-h-[280px] flex flex-col justify-between gap-4 sm:gap-6 border-b lg:border-b-0 lg:border-r border-slate-800">
              <div className="space-y-3 sm:space-y-4">
                <div className="h-3.5 w-36 rounded tiyaso-shimmer-gold" />
                <div className="space-y-2">
                  <div className="h-8 sm:h-10 w-32 rounded-md tiyaso-shimmer-navy" />
                  <div className="h-3.5 w-full max-w-[240px] rounded tiyaso-shimmer-navy" />
                  <div className="h-3.5 w-4/5 max-w-[190px] rounded tiyaso-shimmer-navy" />
                </div>
              </div>

              <div className="pt-3.5 sm:pt-4 border-t border-white/10 space-y-2.5 sm:space-y-3">
                <div className="space-y-1.5">
                  <div className="h-3 w-28 rounded tiyaso-shimmer-navy" />
                  <div className="h-3.5 w-48 rounded tiyaso-shimmer-navy" />
                </div>
                <div className="h-4 w-44 rounded tiyaso-shimmer-gold" />
              </div>
            </div>

            {/* Right Editorial Quote & Client Attribution Column */}
            <div className="lg:col-span-8 p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-5 sm:gap-8">
              <div className="space-y-4 sm:space-y-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="h-4 w-56 sm:w-72 rounded tiyaso-shimmer-gold" />
                  <div className="h-3 w-20 sm:w-28 rounded tiyaso-shimmer shrink-0" />
                </div>

                <div className="space-y-2.5 sm:space-y-3">
                  <div className="h-4 sm:h-5 w-full rounded tiyaso-shimmer" />
                  <div className="h-4 sm:h-5 w-[96%] rounded tiyaso-shimmer" />
                  <div className="h-4 sm:h-5 w-[90%] rounded tiyaso-shimmer" />
                  <div className="h-4 sm:h-5 w-3/4 rounded tiyaso-shimmer" />
                </div>
              </div>

              <div className="pt-4 sm:pt-5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3.5">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#0B2559]/15 dark:bg-[#162747] tiyaso-shimmer shrink-0" />
                <div className="space-y-2 flex-1 max-w-sm">
                  <div className="h-4 w-40 rounded tiyaso-shimmer" />
                  <div className="h-3 w-64 max-w-full rounded tiyaso-shimmer" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Synchronized 4-Column Quick-Jump Deck (md+) & Compact Dots */}
        <div className="space-y-4">
          <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((idx) => {
              const isActive = idx === 0;
              return (
                <div
                  key={idx}
                  className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                    isActive
                      ? 'bg-[#0B2559] dark:bg-[#132342] border-[#0B2559] dark:border-[#C8921F]/60'
                      : 'bg-slate-50 dark:bg-[#0F1B33] border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-3 w-24 rounded tiyaso-shimmer-gold" />
                    <div
                      className={`h-3 w-12 rounded ${
                        isActive ? 'tiyaso-shimmer-navy' : 'tiyaso-shimmer'
                      }`}
                    />
                  </div>
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-lg shrink-0 ${
                        isActive ? 'tiyaso-shimmer-navy' : 'tiyaso-shimmer'
                      }`}
                    />
                    <div className="space-y-1.5 flex-1">
                      <div
                        className={`h-3 w-24 rounded ${
                          isActive ? 'tiyaso-shimmer-navy' : 'tiyaso-shimmer'
                        }`}
                      />
                      <div
                        className={`h-2.5 w-32 rounded ${
                          isActive ? 'tiyaso-shimmer-navy' : 'tiyaso-shimmer'
                        }`}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-2 py-2">
            <div className="h-2 w-7 rounded-full bg-[#0B2559]/70 dark:bg-[#E0A82E]/70" />
            <div className="h-2 w-2 rounded-full bg-slate-300 dark:bg-slate-700" />
            <div className="h-2 w-2 rounded-full bg-slate-300 dark:bg-slate-700" />
            <div className="h-2 w-2 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>
        </div>
      </div>

      <span className="sr-only">Loading verified client testimonials...</span>
    </section>
  );
}

export function HomeFeaturedPackagesSkeleton() {
  return (
    <section
      role="status"
      aria-live="polite"
      aria-label="Loading featured consulting packages"
      data-testid="home-featured-packages-skeleton"
      className="bg-white dark:bg-[#0B1528] border-y border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div className="max-w-2xl w-full space-y-2.5">
            <div className="h-3.5 w-36 rounded tiyaso-shimmer-gold" />
            <div className="h-8 sm:h-10 w-5/6 max-w-lg rounded-lg tiyaso-shimmer" />
            <div className="space-y-1.5 pt-0.5">
              <div className="h-4 w-full max-w-xl rounded tiyaso-shimmer" />
              <div className="h-4 w-3/4 max-w-md rounded tiyaso-shimmer" />
            </div>
          </div>
          <div className="h-4 w-36 rounded tiyaso-shimmer-gold shrink-0" />
        </div>

        {/* 4-Vertical Segmented Switcher */}
        <div className="mb-6 sm:mb-8 w-full sm:w-fit flex items-center gap-1.5 p-1.5 rounded-xl bg-slate-100 dark:bg-[#081021] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="h-10 sm:h-9 w-36 rounded-lg bg-[#0B2559]/90 dark:bg-[#C8921F]/80 shrink-0" />
          <div className="h-10 sm:h-9 w-28 rounded-lg tiyaso-shimmer shrink-0" />
          <div className="h-10 sm:h-9 w-36 rounded-lg tiyaso-shimmer shrink-0" />
          <div className="h-10 sm:h-9 w-28 rounded-lg tiyaso-shimmer shrink-0 hidden sm:block" />
        </div>

        {/* Category Summary Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 mb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-2">
            <div className="h-5 w-64 rounded tiyaso-shimmer" />
            <div className="h-3.5 w-80 max-w-full rounded tiyaso-shimmer" />
          </div>
          <div className="h-4 w-44 rounded tiyaso-shimmer-gold shrink-0" />
        </div>

        {/* Three Service Package Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 items-stretch">
          {[0, 1, 2].map((idx) => {
            const isHighlighted = idx === 1;
            const textShimmer = isHighlighted
              ? 'tiyaso-shimmer-navy'
              : 'tiyaso-shimmer';
            return (
              <div
                key={idx}
                className={`rounded-2xl p-6 sm:p-7 flex flex-col justify-between border ${
                  isHighlighted
                    ? 'bg-[#0B2559] border-[#C8921F]/70 dark:bg-[#102347] dark:border-[#E0A82E]/60'
                    : 'bg-slate-50 dark:bg-[#0F1B33] border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-4">
                  {/* Unboxed Metadata Kicker */}
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-14 rounded tiyaso-shimmer-gold" />
                    <div className={`h-3 w-20 rounded ${textShimmer}`} />
                  </div>

                  {/* Title & Short Description */}
                  <div className="space-y-2">
                    <div className={`h-6 w-4/5 rounded-md ${textShimmer}`} />
                    <div className={`h-3.5 w-full rounded ${textShimmer}`} />
                    <div className={`h-3.5 w-5/6 rounded ${textShimmer}`} />
                  </div>

                  {/* Pricing Line */}
                  <div
                    className={`py-3.5 border-y ${
                      isHighlighted
                        ? 'border-white/15'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div
                      className={`h-6 w-40 rounded-md ${
                        isHighlighted ? 'tiyaso-shimmer-gold' : 'tiyaso-shimmer'
                      }`}
                    />
                  </div>

                  {/* Top 4 Deliverables */}
                  <div className="space-y-2.5 pt-1">
                    {[0, 1, 2, 3].map((lineIdx) => (
                      <div key={lineIdx} className="flex items-center gap-2">
                        <div className="h-2 w-3 rounded tiyaso-shimmer-gold shrink-0" />
                        <div
                          className={`h-3.5 rounded ${textShimmer}`}
                          style={{ width: `${74 + ((lineIdx * 9 + idx * 5) % 22)}%` }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom CTA */}
                <div
                  className={`pt-6 mt-6 border-t ${
                    isHighlighted
                      ? 'border-white/15'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div
                    className={`h-11 w-full rounded-xl sm:rounded-lg ${
                      isHighlighted ? 'tiyaso-shimmer-gold' : 'tiyaso-shimmer'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <span className="sr-only">Loading featured consulting packages...</span>
    </section>
  );
}

export function StatsCounterLedgerSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading advisory track record figures"
      data-testid="stats-counter-ledger-skeleton"
      className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => {
          const cellBorderClasses = [
            'border-slate-200 dark:border-slate-800',
            idx > 0 ? 'border-t' : '',
            idx === 1 ? 'sm:border-t-0 sm:border-l' : '',
            idx === 2 ? 'sm:border-t lg:border-t-0 lg:border-l' : '',
            idx === 3 ? 'sm:border-t sm:border-l lg:border-t-0' : '',
          ]
            .filter(Boolean)
            .join(' ');

          return (
            <div
              key={idx}
              className={`p-5 sm:p-7 lg:p-8 flex flex-col justify-between gap-3 ${cellBorderClasses}`}
            >
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-6 rounded tiyaso-shimmer-gold" />
                  <div className="h-3 w-24 rounded tiyaso-shimmer" />
                </div>
                <div className="h-9 sm:h-10 w-28 rounded-md tiyaso-shimmer" />
                <div className="h-4 w-4/5 rounded tiyaso-shimmer" />
              </div>
              <div className="space-y-1.5 pt-1">
                <div className="h-3 w-full rounded tiyaso-shimmer" />
                <div className="h-3 w-5/6 rounded tiyaso-shimmer" />
              </div>
            </div>
          );
        })}
      </div>

      <span className="sr-only">Loading advisory performance metrics...</span>
    </div>
  );
}

export function ProjectOutcomesChartSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading project outcomes chart"
      data-testid="project-outcomes-chart-skeleton"
      className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
    >
      {/* Header & Interactive Vertical Filter Tabs */}
      <div className="p-5 sm:p-7 lg:px-8 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-3 w-52 rounded tiyaso-shimmer-gold" />
          <div className="h-6 w-72 max-w-full rounded-md tiyaso-shimmer" />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#081021] border border-slate-200 dark:border-slate-800 overflow-hidden w-full lg:w-auto">
          <div className="h-9 sm:h-7 w-20 rounded-lg bg-[#0B2559]/85 dark:bg-[#C8921F]/80 shrink-0" />
          <div className="h-9 sm:h-7 w-24 rounded-lg tiyaso-shimmer shrink-0" />
          <div className="h-9 sm:h-7 w-24 rounded-lg tiyaso-shimmer shrink-0" />
          <div className="h-9 sm:h-7 w-24 rounded-lg tiyaso-shimmer shrink-0 hidden sm:block" />
          <div className="h-9 sm:h-7 w-20 rounded-lg tiyaso-shimmer shrink-0 hidden md:block" />
        </div>
      </div>

      {/* Main Donut Chart & Breakdown Ledger */}
      <div className="p-5 sm:p-7 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* Left Donut Placeholder */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <div className="relative w-full max-w-[270px] sm:max-w-[300px] aspect-square flex items-center justify-center">
            <div className="w-[82%] h-[82%] rounded-full border-[28px] sm:border-[34px] border-slate-200/90 dark:border-slate-800 flex flex-col items-center justify-center gap-2">
              <div className="h-3 w-20 rounded tiyaso-shimmer" />
              <div className="h-7 w-16 rounded-md tiyaso-shimmer" />
              <div className="h-3 w-24 rounded tiyaso-shimmer" />
            </div>
          </div>
          <div className="h-3 w-56 rounded tiyaso-shimmer mt-2" />
        </div>

        {/* Right 3-Row Breakdown Ledger Placeholder */}
        <div className="lg:col-span-7 divide-y divide-slate-200 dark:divide-slate-800 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-4 lg:pt-0 lg:pl-8">
          {[0, 1, 2].map((row) => (
            <div key={row} className="py-4 first:pt-1 last:pb-1 space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="w-3 h-3 rounded-xs tiyaso-shimmer-gold shrink-0" />
                  <div className="h-4 w-32 rounded tiyaso-shimmer" />
                  <div className="hidden sm:block h-3 w-40 rounded tiyaso-shimmer" />
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="h-4 w-10 rounded tiyaso-shimmer" />
                  <div className="h-4 w-12 rounded tiyaso-shimmer-gold" />
                </div>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full tiyaso-shimmer"
                  style={{ width: `${row === 0 ? 64 : row === 1 ? 24 : 16}%` }}
                />
              </div>
              <div className="h-3.5 w-11/12 rounded tiyaso-shimmer" />
            </div>
          ))}
        </div>
      </div>

      <span className="sr-only">Loading project outcomes breakdown chart...</span>
    </div>
  );
}

export function LatestInsightsSkeleton({ count = 3 }: { count?: number }) {
  const items = Array.from({ length: Math.max(1, count) }, (_, i) => i);
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading latest advisory insights"
      data-testid="latest-insights-skeleton"
      className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3.5 -mx-4 px-4 pb-1 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:mx-0 md:px-0 md:pb-0"
    >
      {items.map((idx) => (
        <div
          key={idx}
          className="w-[82vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-xl overflow-hidden flex flex-col"
        >
          <div className="aspect-[16/10] w-full tiyaso-shimmer" />
          <div className="p-4 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <div className="h-3 w-44 rounded tiyaso-shimmer-gold" />
              <div className="space-y-1.5">
                <div className="h-5 w-full rounded tiyaso-shimmer" />
                <div className="h-5 w-4/5 rounded tiyaso-shimmer" />
              </div>
              <div className="space-y-1.5 pt-1">
                <div className="h-3.5 w-full rounded tiyaso-shimmer" />
                <div className="h-3.5 w-11/12 rounded tiyaso-shimmer" />
                <div className="h-3.5 w-3/4 rounded tiyaso-shimmer" />
              </div>
            </div>
            <div className="h-4 w-32 rounded tiyaso-shimmer-gold" />
          </div>
        </div>
      ))}

      <span className="sr-only">Loading latest advisory articles...</span>
    </div>
  );
}
