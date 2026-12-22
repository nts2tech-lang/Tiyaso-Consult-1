import { useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { HomeFeaturedPackagesSkeleton } from './HomeSkeletons';
import {
  FadeInUp,
  FeatureCardMotion,
  SectionHeaderReveal,
  getStaggerDelay,
} from './MotionPrimitives';
import { useAdvisory } from '../context/AdvisoryContext';
import { useLanguage } from '../context/LanguageContext';
import type { PackageCategory, PackageCategorySlug } from '../types/advisory';
import { focusChildBySelector, resolveRovingIndex } from '../utils/a11y';
import {
  formatPackagePrice,
  getPublicCategories,
  getPublicPackagesByCategory,
} from '../utils/packages';

export interface HomeFeaturedPackagesProps {
  /** Optional explicit loading override for previewing or forcing skeleton state. */
  isLoading?: boolean;
}

export function HomeFeaturedPackages({
  isLoading,
}: HomeFeaturedPackagesProps = {}) {
  const { packageCategories, packages, packagesLoading, navigate } = useAdvisory();
  const { t, isHindi, getVerticalCopy } = useLanguage();

  const publicCategories = useMemo(
    () =>
      getPublicCategories(packageCategories).filter(
        (cat) => getPublicPackagesByCategory(packages, cat.id).length > 0
      ),
    [packageCategories, packages]
  );

  const [activeCategoryId, setActiveCategoryId] = useState<PackageCategorySlug>(
    () => publicCategories[0]?.id ?? 'ngo-growth'
  );
  const tablistRef = useRef<HTMLDivElement | null>(null);

  const activeCategory = useMemo(
    () =>
      publicCategories.find((cat) => cat.id === activeCategoryId) ??
      publicCategories[0],
    [publicCategories, activeCategoryId]
  );

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    const result = resolveRovingIndex({
      key: e.key,
      currentIndex: idx,
      count: publicCategories.length,
      orientation: 'horizontal',
    });
    if (!result.handled) return;
    e.preventDefault();
    const nextCat = publicCategories[result.nextIndex];
    if (nextCat) {
      setActiveCategoryId(nextCat.id);
      focusChildBySelector(tablistRef.current, '[role="tab"]', result.nextIndex);
    }
  };

  const featuredThreePackages = useMemo(() => {
    if (!activeCategory) return [];
    return getPublicPackagesByCategory(packages, activeCategory.id).slice(0, 4);
  }, [packages, activeCategory]);

  const showSkeleton =
    Boolean(isLoading) ||
    (packagesLoading && (!activeCategory || featuredThreePackages.length === 0));

  if (showSkeleton) {
    return <HomeFeaturedPackagesSkeleton />;
  }

  if (!activeCategory || featuredThreePackages.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="home-featured-packages-heading"
      className="cv-auto bg-white dark:bg-[#0B1528] border-y border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
        {/* Section Header */}
        <SectionHeaderReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
              {t('featuredPkg.eyebrow')}
            </p>
            <h2
              id="home-featured-packages-heading"
              className="text-2xl sm:text-4xl font-semibold text-[#0B2559] dark:text-white tracking-tight text-balance"
            >
              {t('featuredPkg.heading')}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {t('featuredPkg.description')}
            </p>
          </div>

          <a
            href="/packages"
            onClick={(e) => {
              e.preventDefault();
              navigate('/packages');
            }}
            className="self-start lg:self-auto inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline whitespace-nowrap shrink-0 py-1"
          >
            <span>{t('featuredPkg.viewAll')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </SectionHeaderReveal>

        {/* Interactive Vertical Switcher (Functional Segmented Controls) */}
        <FadeInUp
          delay={0.06}
          distance={14}
          className="mb-6 sm:mb-8 w-full sm:w-fit"
        >
        <div
          ref={tablistRef}
          role="tablist"
          aria-label="Filter featured packages by service vertical"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1.5 rounded-xl bg-slate-100 dark:bg-[#081021] border border-slate-200 dark:border-slate-800 w-full sm:w-fit"
        >
          {publicCategories.map((cat, idx) => {
            const isSelected = cat.id === activeCategory.id;
            const tabLabel = isHindi
              ? cat.id === 'digital-india'
                ? 'डिजिटल इंडिया'
                : getVerticalCopy(cat.id).shortTitle
              : cat.name;
            return (
              <button
                key={cat.id}
                id={`featured-pkg-tab-${cat.id}`}
                type="button"
                role="tab"
                aria-selected={isSelected}
                aria-controls="featured-pkg-panel"
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setActiveCategoryId(cat.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`min-h-[40px] sm:min-h-0 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] font-semibold shadow-xs'
                    : 'text-slate-700 dark:text-slate-300 hover:text-[#0B2559] dark:hover:text-white'
                }`}
              >
                {tabLabel}
              </button>
            );
          })}
        </div>
        </FadeInUp>

        <div
          id="featured-pkg-panel"
          role="tabpanel"
          aria-labelledby={`featured-pkg-tab-${activeCategory.id}`}
        >
        {/* Selected Category Summary Line */}
        {(() => {
          const localizedHeader = (cat: PackageCategory) =>
            cat.id === 'digital-india'
              ? {
                  title: 'डिजिटल इंडिया सेटअप पैकेज',
                  shortTitle: 'डिजिटल इंडिया',
                  tagline:
                    'स्मार्ट क्लासरूम, कॉन्फ्रेंस रूम, ऑनलाइन टीचिंग स्टूडियो, डिजिटल बोर्ड, 3D पैनल और बल्क कंप्यूटर लैब',
                }
              : getVerticalCopy(cat.id);
          const activeLoc = isHindi ? localizedHeader(activeCategory) : null;
          return (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 mb-6 border-b border-slate-200 dark:border-slate-800">
              <div className="space-y-0.5">
                <h3 className="text-base sm:text-lg font-semibold text-[#0B2559] dark:text-white">
                  {activeLoc ? activeLoc.title : activeCategory.displayTitle}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  {activeLoc ? activeLoc.tagline : activeCategory.subtitle}
                </p>
              </div>
              <a
                href={`/packages#${activeCategory.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/packages', activeCategory.slug);
                }}
                className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-semibold text-[#A37010] dark:text-[#E0A82E] hover:underline whitespace-nowrap shrink-0"
              >
                <span>
                  {t('featuredPkg.openCategory', {
                    name: activeLoc ? activeLoc.shortTitle : activeCategory.name,
                  })}
                </span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          );
        })()}

        {/* Service Packages Grid */}
        <div
          className={
            featuredThreePackages.length === 1
              ? 'grid grid-cols-1 max-w-xl mx-auto gap-5 sm:gap-6 items-stretch'
              : featuredThreePackages.length === 2 || featuredThreePackages.length === 4
                ? 'grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 items-stretch'
                : 'grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 items-stretch'
          }
        >
          {featuredThreePackages.map((pkg, idx) => {
            const priceInfo = formatPackagePrice(pkg);
            const isHighlighted =
              pkg.isRecommended || pkg.isPopular || (featuredThreePackages.length === 1 && pkg.cardTheme === 'navy');
            const tierIndex = String(idx + 1).padStart(2, '0');

            return (
              <FeatureCardMotion
                as="article"
                key={`${activeCategory.id}-${pkg.id}`}
                delay={getStaggerDelay(idx, 0.08)}
                hoverLift
                className={`rounded-2xl p-6 sm:p-7 flex flex-col justify-between transition-colors border ${
                  isHighlighted
                    ? 'bg-[#0B2559] text-white border-[#C8921F]/70 dark:bg-[#102347] dark:border-[#E0A82E]/60'
                    : 'bg-slate-50 dark:bg-[#0F1B33] text-slate-900 dark:text-white border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="space-y-4">
                  {/* Unboxed Metadata Kicker (Zero-Pill Discipline) */}
                  <div
                    className={`flex flex-wrap items-center gap-2 text-xs ${
                      isHighlighted
                        ? 'text-[#F0C466]'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <span className="font-mono font-semibold tabular-nums">
                      Tier {tierIndex}
                    </span>
                    {pkg.duration && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{pkg.duration}</span>
                      </>
                    )}
                    {isHighlighted && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold">Most Chosen</span>
                      </>
                    )}
                  </div>

                  {/* Package Title & Description */}
                  <div className="space-y-1.5">
                    <h4
                      className={`text-lg sm:text-xl font-editorial font-semibold leading-snug ${
                        isHighlighted
                          ? 'text-white'
                          : 'text-[#0B2559] dark:text-white'
                      }`}
                    >
                      {pkg.name}
                    </h4>
                    <p
                      className={`text-xs sm:text-sm leading-relaxed ${
                        isHighlighted
                          ? 'text-slate-200'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {pkg.shortDescription}
                    </p>
                  </div>

                  {/* Pricing Line */}
                  <div
                    className={`pt-3 pb-3 border-y ${
                      isHighlighted
                        ? 'border-white/15'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span
                        className={`text-lg sm:text-xl font-semibold font-mono tabular-nums ${
                          isHighlighted
                            ? 'text-[#F0C466]'
                            : 'text-[#0B2559] dark:text-[#E0A82E]'
                        }`}
                      >
                        {priceInfo.primaryLabel}
                      </span>
                      {priceInfo.previousLabel && (
                        <span
                          className={`text-xs line-through font-mono tabular-nums ${
                            isHighlighted
                              ? 'text-slate-300'
                              : 'text-slate-400 dark:text-slate-500'
                          }`}
                        >
                          {priceInfo.previousLabel}
                        </span>
                      )}
                      {priceInfo.discountBadge && (
                        <span
                          className={`text-xs font-semibold ${
                            isHighlighted
                              ? 'text-emerald-300'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          · {priceInfo.discountBadge}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Top 4 Key Deliverables */}
                  <ul className="space-y-2 text-xs sm:text-sm">
                    {pkg.features.slice(0, 4).map((feat) => (
                      <li
                        key={feat.id}
                        className={`flex items-start gap-2 leading-snug ${
                          isHighlighted
                            ? 'text-slate-100'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span
                          className={`font-bold shrink-0 ${
                            isHighlighted
                              ? 'text-[#E0A82E]'
                              : 'text-[#C8921F]'
                          }`}
                          aria-hidden="true"
                        >
                          —
                        </span>
                        <span>{feat.text}</span>
                      </li>
                    ))}
                    {pkg.features.length > 4 && (
                      <li
                        className={`text-xs pt-0.5 tabular-nums ${
                          isHighlighted
                            ? 'text-slate-300'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        +{pkg.features.length - 4} more deliverables inside package
                      </li>
                    )}
                  </ul>
                </div>

                {/* Direct Redirect CTA to /packages#<category> */}
                <div className="pt-6 mt-6 border-t border-current/10">
                  <a
                    href={`/packages#${activeCategory.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate('/packages', activeCategory.slug);
                    }}
                    className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl sm:rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] whitespace-nowrap ${
                      isHighlighted
                        ? 'bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229]'
                        : 'bg-[#0B2559] hover:bg-[#123375] dark:bg-slate-800 dark:hover:bg-slate-700 text-white'
                    }`}
                  >
                    <span>{t('featuredPkg.viewDetailsAndCompare')}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </FeatureCardMotion>
            );
          })}
        </div>
        </div>
      </div>
    </section>
  );
}
