import { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  Scale,
  Sparkles,
} from 'lucide-react';
import type { AdvisoryPackage } from '../types/advisory';
import { formatPackagePrice } from '../utils/packages';
import { PackageIcon } from './PackageIcon';
import { ResponsiveImage } from './ResponsiveImage';

interface PackageCardProps {
  pkg: AdvisoryPackage;
  categoryName?: string;
  onSelectCta: (pkg: AdvisoryPackage) => void;
  onViewDetails: (pkg: AdvisoryPackage) => void;
  previewMode?: boolean;
  isSelectedForCompare?: boolean;
  compareDisabled?: boolean;
  onToggleCompare?: (pkg: AdvisoryPackage) => void;
}

export function PackageCard({
  pkg,
  categoryName,
  onSelectCta,
  onViewDetails,
  previewMode = false,
  isSelectedForCompare = false,
  compareDisabled = false,
  onToggleCompare,
}: PackageCardProps) {
  const [expandedDesc, setExpandedDesc] = useState(false);
  const [showAllFeatures, setShowAllFeatures] = useState(false);
  const priceDisplay = formatPackagePrice(pkg);
  const isNavy = pkg.cardTheme === 'navy';
  const isGold = pkg.cardTheme === 'gold';
  const highlightedTier = pkg.isRecommended || isNavy;
  const collapseThreshold = 9;
  const shouldCollapse = pkg.features.length > collapseThreshold;
  const visibleFeatures =
    shouldCollapse && !showAllFeatures
      ? pkg.features.slice(0, 8)
      : pkg.features;
  const remainingCount = Math.max(0, pkg.features.length - visibleFeatures.length);
  const hasFullDescription =
    Boolean(pkg.fullDescription?.trim()) &&
    pkg.fullDescription.trim() !== pkg.shortDescription.trim();

  const surfaceClasses = isNavy
    ? 'bg-[#081A3E] text-white border-[#C8921F]/60 shadow-[0_22px_50px_-24px_rgba(6,18,41,0.65)]'
    : isGold
      ? 'bg-gradient-to-b from-[#FDFBF5] to-white dark:from-[#121D34] dark:to-[#0F1B33] text-slate-900 dark:text-slate-100 border-[#C8921F]/45 dark:border-[#C8921F]/40 shadow-sm'
      : 'bg-white dark:bg-[#0F1B33] text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800 shadow-sm';

  const subtleText = isNavy
    ? 'text-slate-300'
    : 'text-slate-600 dark:text-slate-300';

  const mutedText = isNavy
    ? 'text-slate-400'
    : 'text-slate-500 dark:text-slate-400';

  const dividerColor = isNavy
    ? 'border-white/10'
    : 'border-slate-200/80 dark:border-slate-800';

  const badgeLabel =
    pkg.badgeText.trim() ||
    (pkg.isRecommended ? 'Recommended' : pkg.isPopular ? 'Popular' : '');

  return (
    <article
      data-testid={`package-card-${pkg.id}`}
      className={`relative flex flex-col rounded-2xl border transition-all duration-200 overflow-hidden ${surfaceClasses} ${
        isSelectedForCompare
          ? 'ring-2 ring-[#C8921F] shadow-lg'
          : highlightedTier
            ? 'lg:-translate-y-1.5 ring-1 ring-[#C8921F]/35'
            : 'hover:-translate-y-1 hover:shadow-lg'
      }`}
    >
      {/* Top gold architectural hairline on recommended / featured / gold cards */}
      {(highlightedTier || isGold || pkg.isFeatured) && (
        <div
          aria-hidden="true"
          className="h-1 w-full bg-gradient-to-r from-[#C8921F] via-[#E8BA4C] to-[#C8921F]"
        />
      )}

      {/* Optional Admin-Configured Package Cover Visual */}
      {pkg.image && (
        <div className="relative h-28 w-full overflow-hidden border-b border-slate-200/70 dark:border-slate-800/80 bg-[#061229]">
          <ResponsiveImage
            src={pkg.image}
            alt={`${pkg.name} — ${categoryName || 'TiyaSo Advisory Consultation'}`}
            preset="card-third"
            className="w-full h-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
          />
          <div
            aria-hidden="true"
            className={`absolute inset-0 ${
              isNavy
                ? 'bg-gradient-to-t from-[#081A3E] via-[#081A3E]/45 to-transparent'
                : 'bg-gradient-to-t from-[#061229]/65 via-[#061229]/20 to-transparent'
            }`}
          />
          {badgeLabel && (
            <span
              className={`absolute top-3 right-3 text-[10px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-md shadow-sm ${
                isNavy
                  ? 'bg-[#C8921F] text-[#061229]'
                  : 'bg-[#061229]/90 text-[#E8BA4C] border border-[#C8921F]/40'
              }`}
            >
              {badgeLabel}
            </span>
          )}
        </div>
      )}

      <div className="p-6 sm:p-7 flex flex-col flex-1">
        {/* Card Header: Icon + Optional Editorial Label */}
        <div className="flex items-start justify-between gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
              isNavy
                ? 'bg-[#C8921F]/20 text-[#E8BA4C] border border-[#C8921F]/40'
                : isGold
                  ? 'bg-[#C8921F]/15 text-[#9A6A0C] dark:text-[#E8BA4C] border border-[#C8921F]/30'
                  : 'bg-[#0B2559]/8 dark:bg-slate-800 text-[#0B2559] dark:text-[#E0A82E] border border-slate-200/70 dark:border-slate-700'
            }`}
          >
            <PackageIcon icon={pkg.icon} className="w-5 h-5" />
          </div>

          <div className="flex flex-col items-end gap-1 text-right">
            {badgeLabel && !pkg.image && (
              <span
                className={`text-[11px] font-semibold tracking-wider uppercase px-2.5 py-1 rounded-md ${
                  isNavy
                    ? 'bg-[#C8921F] text-[#061229]'
                    : 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]'
                }`}
              >
                {badgeLabel}
              </span>
            )}
            {categoryName && previewMode && (
              <span className={`text-[11px] ${mutedText}`}>{categoryName}</span>
            )}
          </div>
        </div>

        {/* Title & Subtitle */}
        <div className="mt-5">
          <h3
            className={`text-xl font-semibold tracking-tight leading-snug ${
              isNavy ? 'text-white' : 'text-[#0B2559] dark:text-white'
            }`}
          >
            {pkg.name}
          </h3>
          {pkg.subtitle && (
            <p
              className={`mt-1 text-xs font-medium leading-relaxed ${
                isNavy ? 'text-[#E8BA4C]' : 'text-[#9A6A0C] dark:text-[#E0A82E]'
              }`}
            >
              {pkg.subtitle}
            </p>
          )}
        </div>

        {/* Pricing Presentation */}
        <div className={`mt-5 pt-5 border-t ${dividerColor}`}>
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <span
              className={`text-2xl sm:text-[26px] font-semibold tracking-tight tabular-nums ${
                isNavy ? 'text-white' : 'text-[#0B2559] dark:text-white'
              }`}
            >
              {priceDisplay.primaryLabel}
            </span>
            {priceDisplay.previousLabel && (
              <span className={`text-sm line-through tabular-nums ${mutedText}`}>
                {priceDisplay.previousLabel}
              </span>
            )}
            {priceDisplay.discountBadge && (
              <span
                className={`text-xs font-semibold ${
                  isNavy
                    ? 'text-emerald-300'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {priceDisplay.discountBadge}
              </span>
            )}
          </div>

          <div className={`mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs ${mutedText}`}>
            {pkg.duration && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{pkg.duration}</span>
              </span>
            )}
            {!priceDisplay.hasNumericPrice && (
              <span>Custom scope quotation</span>
            )}
          </div>
        </div>

        {/* Short Description + Inline Read More */}
        <div className="mt-4 space-y-2">
          <p className={`text-sm leading-relaxed ${subtleText}`}>
            {pkg.shortDescription}
          </p>
          {expandedDesc && hasFullDescription && (
            <p className={`text-xs leading-relaxed pt-1 ${mutedText}`}>
              {pkg.fullDescription}
            </p>
          )}
          {hasFullDescription && (
            <button
              type="button"
              aria-expanded={expandedDesc}
              onClick={() => setExpandedDesc((prev) => !prev)}
              className={`inline-flex items-center gap-1 text-xs font-semibold transition-colors ${
                isNavy
                  ? 'text-[#E8BA4C] hover:text-white'
                  : 'text-[#0B2559] dark:text-[#E8BA4C] hover:opacity-80'
              }`}
            >
              <span>{expandedDesc ? 'Show less' : 'Read more'}</span>
              {expandedDesc ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        {/* Included Services / Features */}
        <div className={`mt-5 pt-5 border-t ${dividerColor} flex-1`}>
          <div
            className={`text-[11px] font-semibold uppercase tracking-wider mb-3 ${mutedText}`}
          >
            Included Advisory Scope ({pkg.features.length})
          </div>
          <ol className="space-y-2">
            {visibleFeatures.map((feature, featIdx) => (
              <li key={feature.id} className="flex items-start gap-2.5">
                <span
                  className={`mt-0.5 min-w-[20px] h-5 px-1 rounded-md text-[10px] font-semibold font-mono tabular-nums flex items-center justify-center shrink-0 ${
                    feature.highlighted
                      ? isNavy
                        ? 'bg-[#C8921F] text-[#061229]'
                        : 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]'
                      : isNavy
                        ? 'bg-white/10 text-[#E8BA4C]'
                        : 'bg-slate-100 dark:bg-slate-800 text-[#0B2559] dark:text-[#E0A82E]'
                  }`}
                >
                  {featIdx + 1}
                </span>
                <div className="min-w-0">
                  <div
                    className={`text-[13px] leading-snug ${
                      feature.highlighted
                        ? isNavy
                          ? 'font-semibold text-white'
                          : 'font-semibold text-slate-900 dark:text-white'
                        : isNavy
                          ? 'text-slate-200'
                          : 'text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {feature.text}
                  </div>
                  {feature.description && (
                    <div className={`text-[11px] leading-relaxed mt-0.5 ${mutedText}`}>
                      {feature.description}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>

          {shouldCollapse && (
            <button
              type="button"
              aria-expanded={showAllFeatures}
              onClick={() => setShowAllFeatures((prev) => !prev)}
              className={`mt-3 inline-flex items-center gap-1.5 text-xs font-semibold underline underline-offset-4 ${
                isNavy
                  ? 'text-[#E8BA4C] hover:text-white'
                  : 'text-[#0B2559] dark:text-[#E0A82E] hover:opacity-80'
              }`}
            >
              {showAllFeatures ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Show fewer deliverables</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    Show all {pkg.features.length} deliverables (+{remainingCount} more)
                  </span>
                </>
              )}
            </button>
          )}

          {/* Additional Benefits */}
          {pkg.additionalBenefits.length > 0 && (
            <div className={`mt-4 pt-4 border-t ${dividerColor}`}>
              <div
                className={`text-[11px] font-semibold uppercase tracking-wider mb-2 inline-flex items-center gap-1.5 ${
                  isNavy ? 'text-[#E8BA4C]' : 'text-[#9A6A0C] dark:text-[#E0A82E]'
                }`}
              >
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                <span>Additional Benefits</span>
              </div>
              <ul className="space-y-1.5">
                {pkg.additionalBenefits.slice(0, 3).map((benefit, idx) => (
                  <li
                    key={`${pkg.id}-ben-${idx}`}
                    className={`text-xs leading-relaxed flex items-start gap-2 ${subtleText}`}
                  >
                    <span className="text-[#C8921F] font-bold leading-none mt-1">·</span>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Terms / Draft Notice */}
        {(pkg.termsAndConditions || pkg.isDraftSample) && (
          <div className={`mt-4 pt-3 border-t ${dividerColor} space-y-1.5`}>
            {pkg.termsAndConditions && (
              <p className={`text-[11px] leading-relaxed line-clamp-2 ${mutedText}`}>
                {pkg.termsAndConditions}
              </p>
            )}
            {pkg.isDraftSample && (
              <p
                className={`text-[11px] flex items-center gap-1.5 ${
                  isNavy ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Info className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Draft sample scope — final deliverables &amp; fee confirmed on consultation.</span>
              </p>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => onSelectCta(pkg)}
            aria-label={`${pkg.ctaText || 'Get This Package'} for ${pkg.name}`}
            className={`w-full min-h-[46px] px-5 py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8921F] ${
              isNavy
                ? 'bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229]'
                : 'bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229]'
            }`}
          >
            <span>{pkg.ctaText || 'Get This Package'}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onViewDetails(pkg)}
            aria-label={`View full details for ${pkg.name}`}
            className={`w-full min-h-[40px] px-4 py-2 rounded-xl text-xs font-medium transition-colors border whitespace-nowrap ${
              isNavy
                ? 'border-white/20 text-slate-200 hover:bg-white/10'
                : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            View Full Deliverables &amp; Terms
          </button>

          {onToggleCompare && !previewMode && (
            <button
              type="button"
              data-testid={`compare-toggle-${pkg.id}`}
              aria-pressed={isSelectedForCompare}
              aria-label={
                isSelectedForCompare
                  ? `Remove ${pkg.name} from comparison`
                  : `Add ${pkg.name} to comparison`
              }
              disabled={compareDisabled && !isSelectedForCompare}
              title={
                compareDisabled && !isSelectedForCompare
                  ? 'Maximum 3 packages can be compared at once'
                  : isSelectedForCompare
                    ? 'Remove from comparison'
                    : 'Compare up to 3 packages side by side'
              }
              onClick={() => onToggleCompare(pkg)}
              className={`w-full min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors border whitespace-nowrap ${
                isSelectedForCompare
                  ? isNavy
                    ? 'bg-[#C8921F]/20 border-[#E8BA4C] text-[#E8BA4C]'
                    : 'bg-[#C8921F]/12 border-[#C8921F] text-[#9A6A0C] dark:text-[#E8BA4C]'
                  : compareDisabled
                    ? isNavy
                      ? 'border-white/10 text-slate-500 cursor-not-allowed'
                      : 'border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
                    : isNavy
                      ? 'border-white/15 text-slate-300 hover:bg-white/10'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-[#C8921F]/60 hover:text-[#0B2559] dark:hover:text-white'
              }`}
            >
              {isSelectedForCompare ? (
                <>
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Selected for Compare</span>
                </>
              ) : (
                <>
                  <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{compareDisabled ? 'Max 3 Selected' : 'Add to Compare'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
