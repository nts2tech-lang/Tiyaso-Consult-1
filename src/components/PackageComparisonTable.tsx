import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  Minus,
  Scale,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { AdvisoryPackage, PackageCategory } from '../types/advisory';
import {
  MAX_COMPARE_PACKAGES,
  buildComparisonFeatureRows,
  formatPackagePrice,
} from '../utils/packages';
import { PackageIcon } from './PackageIcon';

interface PackageComparisonTableProps {
  selectedPackages: AdvisoryPackage[];
  categories: PackageCategory[];
  isExpanded: boolean;
  onToggleExpand: () => void;
  onRemovePackage: (packageId: string) => void;
  onClearAll: () => void;
  onSelectCta: (pkg: AdvisoryPackage, categoryName: string) => void;
  onViewDetails: (pkg: AdvisoryPackage, categoryName: string) => void;
  limitNotice?: string | null;
}

export function PackageComparisonTable({
  selectedPackages,
  categories,
  isExpanded,
  onToggleExpand,
  onRemovePackage,
  onClearAll,
  onSelectCta,
  onViewDetails,
  limitNotice,
}: PackageComparisonTableProps) {
  const [differencesOnly, setDifferencesOnly] = useState(false);

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const featureRows = useMemo(
    () =>
      buildComparisonFeatureRows(selectedPackages, {
        differencesOnly,
      }),
    [selectedPackages, differencesOnly]
  );

  const totalUniqueFeatures = useMemo(
    () => buildComparisonFeatureRows(selectedPackages).length,
    [selectedPackages]
  );

  const canCompare = selectedPackages.length >= 2;
  const emptySlots = Math.max(0, MAX_COMPARE_PACKAGES - selectedPackages.length);

  if (selectedPackages.length === 0) return null;

  return (
    <section
      id="package-comparison-panel"
      aria-labelledby="package-comparison-heading"
      data-testid="package-comparison-panel"
      className="scroll-mt-32 rounded-2xl bg-white dark:bg-[#0F1B33] border border-[#C8921F]/45 dark:border-[#C8921F]/40 shadow-sm overflow-hidden"
    >
      {/* Top Selection Bar */}
      <div className="bg-[#061229] text-white px-5 sm:px-6 py-4 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <Scale className="w-4 h-4 text-[#E8BA4C] shrink-0" aria-hidden="true" />
            <span className="font-semibold text-[#E8BA4C]">Package Comparison</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {selectedPackages.length} of {MAX_COMPARE_PACKAGES} selected
            </span>
          </div>
          <h2
            id="package-comparison-heading"
            className="text-base sm:text-lg font-semibold text-white tracking-tight"
          >
            Compare Selected Advisory Packages Side by Side
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-white/20 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
          >
            Clear All
          </button>
          <button
            type="button"
            disabled={!canCompare}
            onClick={onToggleExpand}
            aria-expanded={isExpanded && canCompare}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              canCompare
                ? 'bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229]'
                : 'bg-white/10 text-slate-400 cursor-not-allowed'
            }`}
          >
            <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {!canCompare
                ? 'Select 1 More to Compare'
                : isExpanded
                  ? 'Hide Comparison Table'
                  : `Compare ${selectedPackages.length} Packages`}
            </span>
          </button>
        </div>
      </div>

      {/* Limit Reached Feedback */}
      {limitNotice && (
        <div
          role="status"
          className="px-5 sm:px-6 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200/80 dark:border-amber-800/70 text-xs text-amber-900 dark:text-amber-200"
        >
          {limitNotice}
        </div>
      )}

      {/* Selected Slots Preview Strip */}
      <div className="px-5 sm:px-6 py-4 bg-slate-50/70 dark:bg-[#0B1528]/60 border-b border-slate-200 dark:border-slate-800">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {selectedPackages.map((pkg) => {
            const catName = categoryNameMap.get(pkg.categoryId) || pkg.categoryId;
            const formatted = formatPackagePrice(pkg);
            return (
              <div
                key={pkg.id}
                data-testid={`compare-slot-${pkg.id}`}
                className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-[#0B2559]/8 dark:bg-slate-800 text-[#0B2559] dark:text-[#E8BA4C] inline-flex items-center justify-center shrink-0 mt-0.5">
                    <PackageIcon icon={pkg.icon} className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0B2559] dark:text-white truncate">
                      {pkg.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      <span>{catName}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums font-medium text-slate-700 dark:text-slate-300">
                        {formatted.primaryLabel}
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemovePackage(pkg.id)}
                  aria-label={`Remove ${pkg.name} from comparison`}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          })}

          {Array.from({ length: emptySlots }).map((_, idx) => (
            <div
              key={`empty-slot-${idx}`}
              className="flex items-center justify-center p-3.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 min-h-[64px]"
            >
              Select another package below to compare ({selectedPackages.length + idx + 1}/{MAX_COMPARE_PACKAGES})
            </div>
          ))}
        </div>
      </div>

      {/* Side-by-Side Feature Comparison Table */}
      {isExpanded && canCompare && (
        <div data-testid="package-comparison-table-container">
          {/* Table Controls Row */}
          <div className="px-5 sm:px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#0F1B33]">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Showing{' '}
              <span className="font-semibold text-[#0B2559] dark:text-white tabular-nums">
                {featureRows.length}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-[#0B2559] dark:text-white tabular-nums">
                {totalUniqueFeatures}
              </span>{' '}
              deliverable rows across{' '}
              <span className="font-semibold text-[#0B2559] dark:text-white tabular-nums">
                {selectedPackages.length}
              </span>{' '}
              packages
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={differencesOnly}
              onClick={() => setDifferencesOnly((prev) => !prev)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                differencesOnly
                  ? 'border-[#C8921F] bg-[#C8921F]/12 text-[#9A6A0C] dark:text-[#E8BA4C]'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{differencesOnly ? 'Showing Differences Only' : 'Show Differences Only'}</span>
            </button>
          </div>

          {/* Responsive Side-by-Side Matrix */}
          <div className="overflow-x-auto">
            <table
              data-testid="package-comparison-table"
              className="w-full text-left border-collapse min-w-[680px]"
            >
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0B1528] border-b border-slate-200 dark:border-slate-800">
                  <th
                    scope="col"
                    className="py-4 px-5 text-xs font-semibold text-slate-600 dark:text-slate-300 w-[28%] align-top"
                  >
                    Feature &amp; Deliverable
                  </th>
                  {selectedPackages.map((pkg) => {
                    const catName = categoryNameMap.get(pkg.categoryId) || pkg.categoryId;
                    const formatted = formatPackagePrice(pkg);
                    return (
                      <th
                        key={pkg.id}
                        scope="col"
                        className="py-4 px-4 align-top border-l border-slate-200/80 dark:border-slate-800"
                        style={{
                          width: `${72 / selectedPackages.length}%`,
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[11px] font-medium text-[#9A6A0C] dark:text-[#E8BA4C]">
                              {catName}
                              {pkg.badgeText ? ` · ${pkg.badgeText}` : ''}
                            </div>
                            <div className="mt-1 text-sm font-semibold text-[#0B2559] dark:text-white leading-snug">
                              {pkg.name}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemovePackage(pkg.id)}
                            aria-label={`Remove ${pkg.name} column`}
                            className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-800 shrink-0"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <span className="text-base font-semibold text-[#0B2559] dark:text-white tabular-nums">
                            {formatted.primaryLabel}
                          </span>
                          {formatted.previousLabel && (
                            <span className="text-xs line-through text-slate-400 tabular-nums">
                              {formatted.previousLabel}
                            </span>
                          )}
                          {formatted.discountBadge && (
                            <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                              {formatted.discountBadge}
                            </span>
                          )}
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs sm:text-[13px]">
                {/* Overview: Duration */}
                <tr>
                  <th
                    scope="row"
                    className="py-3.5 px-5 font-semibold text-slate-700 dark:text-slate-200 bg-slate-50/40 dark:bg-[#0B1528]/30"
                  >
                    Typical Timeline
                  </th>
                  {selectedPackages.map((pkg) => (
                    <td
                      key={`${pkg.id}-duration`}
                      className="py-3.5 px-4 text-slate-700 dark:text-slate-300 border-l border-slate-200/70 dark:border-slate-800"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#C8921F] shrink-0" aria-hidden="true" />
                        <span>{pkg.duration || 'Custom schedule'}</span>
                      </span>
                    </td>
                  ))}
                </tr>

                {/* Overview: Positioning / Subtitle */}
                <tr>
                  <th
                    scope="row"
                    className="py-3.5 px-5 font-semibold text-slate-700 dark:text-slate-200 bg-slate-50/40 dark:bg-[#0B1528]/30 align-top"
                  >
                    Best Suited For
                  </th>
                  {selectedPackages.map((pkg) => (
                    <td
                      key={`${pkg.id}-subtitle`}
                      className="py-3.5 px-4 text-slate-600 dark:text-slate-300 border-l border-slate-200/70 dark:border-slate-800 align-top leading-relaxed"
                    >
                      {pkg.subtitle || pkg.shortDescription}
                    </td>
                  ))}
                </tr>

                {/* Section Divider: Included Features */}
                <tr className="bg-[#061229]/[0.03] dark:bg-white/[0.03]">
                  <td
                    colSpan={selectedPackages.length + 1}
                    className="py-2.5 px-5 text-[11px] font-semibold tracking-wider text-[#0B2559] dark:text-[#E8BA4C]"
                  >
                    Included Services &amp; Deliverables ({featureRows.length})
                  </td>
                </tr>

                {featureRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={selectedPackages.length + 1}
                      className="py-8 px-5 text-center text-xs text-slate-500 dark:text-slate-400"
                    >
                      All selected packages include the same feature set. Turn off &ldquo;Show Differences Only&rdquo; to view every shared deliverable.
                    </td>
                  </tr>
                ) : (
                  featureRows.map((row) => (
                    <tr
                      key={row.key}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/25 transition-colors"
                    >
                      <th
                        scope="row"
                        className="py-3 px-5 font-medium text-slate-800 dark:text-slate-200 align-top"
                      >
                        {row.label}
                      </th>
                      {row.cells.map((cell) => (
                        <td
                          key={`${row.key}-${cell.packageId}`}
                          className="py-3 px-4 border-l border-slate-200/70 dark:border-slate-800 align-top"
                        >
                          {cell.included ? (
                            <div className="space-y-1">
                              <div className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                                <span className="w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-950/70 inline-flex items-center justify-center shrink-0">
                                  <Check className="w-2.5 h-2.5 stroke-[3]" aria-hidden="true" />
                                </span>
                                <span>Included</span>
                              </div>
                              {cell.description && (
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                                  {cell.description}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span
                              className="inline-flex items-center gap-1 text-slate-400 dark:text-slate-600"
                              aria-label="Not included"
                            >
                              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span className="text-[11px]">Not included</span>
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))
                )}

                {/* Additional Benefits */}
                <tr>
                  <th
                    scope="row"
                    className="py-3.5 px-5 font-semibold text-slate-700 dark:text-slate-200 bg-slate-50/40 dark:bg-[#0B1528]/30 align-top"
                  >
                    Additional Benefits
                  </th>
                  {selectedPackages.map((pkg) => (
                    <td
                      key={`${pkg.id}-benefits`}
                      className="py-3.5 px-4 text-slate-600 dark:text-slate-300 border-l border-slate-200/70 dark:border-slate-800 align-top"
                    >
                      {pkg.additionalBenefits.length > 0 ? (
                        <ul className="space-y-1">
                          {pkg.additionalBenefits.map((benefit, idx) => (
                            <li key={`${pkg.id}-cmp-ben-${idx}`} className="leading-relaxed">
                              · {benefit}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <span className="text-slate-400">Standard advisory desk</span>
                      )}
                    </td>
                  ))}
                </tr>

                {/* Action Row */}
                <tr className="bg-slate-50/80 dark:bg-[#0B1528]/70">
                  <th
                    scope="row"
                    className="py-4 px-5 font-semibold text-slate-700 dark:text-slate-200 align-middle"
                  >
                    Next Step
                  </th>
                  {selectedPackages.map((pkg) => {
                    const catName = categoryNameMap.get(pkg.categoryId) || pkg.categoryId;
                    return (
                      <td
                        key={`${pkg.id}-actions`}
                        className="py-4 px-4 border-l border-slate-200/70 dark:border-slate-800 align-middle"
                      >
                        <div className="flex flex-col gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectCta(pkg, catName)}
                            className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                          >
                            <span>{pkg.ctaText || 'Get This Package'}</span>
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onViewDetails(pkg, catName)}
                            className="w-full min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                          >
                            View Full Details
                          </button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
