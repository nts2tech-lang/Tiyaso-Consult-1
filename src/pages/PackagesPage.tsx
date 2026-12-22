import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CalendarPlus,
  Check,
  LayoutGrid,
  MessageCircle,
  Phone,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { FadeInUp, getStaggerDelay } from '../components/MotionPrimitives';
import { PackageCard } from '../components/PackageCard';
import { PackageComparisonTable } from '../components/PackageComparisonTable';
import { PackageDetailsModal } from '../components/PackageDetailsModal';
import { PackageEnquiryModal } from '../components/PackageEnquiryModal';
import { PackageIcon } from '../components/PackageIcon';
import { PackagesCatalogSkeleton } from '../components/PackagesPageSkeleton';
import { ResponsiveImage } from '../components/ResponsiveImage';
import { useAdvisory } from '../context/AdvisoryContext';
import { useLanguage } from '../context/LanguageContext';
import type {
  AdvisoryPackage,
  PackageCategory,
  PackageCategorySlug,
  RoutePath,
} from '../types/advisory';
import {
  MAX_COMPARE_PACKAGES,
  formatPackagePrice,
  getPublicCategories,
  getPublicPackagesByCategory,
  toggleComparePackageSelection,
} from '../utils/packages';
import { focusChildBySelector, resolveRovingIndex } from '../utils/a11y';
import { buildWhatsAppUrl } from '../utils/seo';
import { validateSafeUrl } from '../utils/validators';

export function PackagesPage() {
  const {
    packageCategories,
    packages,
    packagesLoading,
    packagesError,
    siteConfig,
    navigate,
    openBookingModal,
  } = useAdvisory();
  const { t, isHindi, getVerticalCopy } = useLanguage();

  const publicCategories = useMemo(
    () => getPublicCategories(packageCategories),
    [packageCategories]
  );

  const [selectedCategoryId, setSelectedCategoryId] = useState<PackageCategorySlug>(() => {
    if (typeof window !== 'undefined' && window.location.hash) {
      const rawHash = window.location.hash
        .replace(/^#/, '')
        .replace(/^packages-/, '');
      const matched = publicCategories.find(
        (c) => c.slug === rawHash || c.id === rawHash
      );
      if (matched) return matched.id;
    }
    return publicCategories[0]?.id ?? 'ngo-growth';
  });
  const [viewMode, setViewMode] = useState<'tabbed' | 'all'>('tabbed');
  const [detailsPkg, setDetailsPkg] = useState<{
    pkg: AdvisoryPackage;
    categoryName: string;
  } | null>(null);
  const [enquiryPkg, setEnquiryPkg] = useState<{
    pkg: AdvisoryPackage;
    categoryName: string;
  } | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [comparisonExpanded, setComparisonExpanded] = useState(false);
  const [compareLimitNotice, setCompareLimitNotice] = useState<string | null>(null);

  const activeCategory: PackageCategory | undefined = useMemo(() => {
    return (
      publicCategories.find((c) => c.id === selectedCategoryId) ??
      publicCategories[0]
    );
  }, [publicCategories, selectedCategoryId]);

  const categoriesToRender = useMemo(() => {
    if (viewMode === 'all') return publicCategories;
    return activeCategory ? [activeCategory] : [];
  }, [viewMode, publicCategories, activeCategory]);

  const catalogRef = useRef<HTMLDivElement | null>(null);
  const categoryTablistRef = useRef<HTMLDivElement | null>(null);

  // Respect hash deep-links like /packages#packages-ngo-growth or /packages#ngo-growth
  useEffect(() => {
    const rawHash = window.location.hash.replace(/^#/, '').replace(/^packages-/, '');
    if (!rawHash) return;
    const matched = publicCategories.find(
      (c) => c.slug === rawHash || c.id === rawHash
    );
    if (matched) {
      setSelectedCategoryId(matched.id);
      requestAnimationFrame(() => {
        document
          .getElementById(`packages-${matched.slug}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, [publicCategories]);

  const handleCategoryTabClick = (cat: PackageCategory) => {
    setSelectedCategoryId(cat.id);
    if (viewMode === 'all') {
      const sectionEl = document.getElementById(`packages-${cat.slug}`);
      if (sectionEl) {
        sectionEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      return;
    }
    if (catalogRef.current) {
      const top = catalogRef.current.getBoundingClientRect().top + window.scrollY;
      if (window.scrollY > top - 140) {
        catalogRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const handleCategoryTabKeyDown = (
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
      handleCategoryTabClick(nextCat);
      focusChildBySelector(
        categoryTablistRef.current,
        '[role="tab"]',
        result.nextIndex
      );
    }
  };

  const totalPublishedPackages = useMemo(
    () => packages.filter((p) => p.isPublished && p.isActive).length,
    [packages]
  );

  const selectedComparePackages = useMemo(() => {
    const publicById = new Map(
      packages.filter((p) => p.isPublished && p.isActive).map((p) => [p.id, p])
    );
    return compareIds
      .map((id) => publicById.get(id))
      .filter((p): p is AdvisoryPackage => Boolean(p));
  }, [packages, compareIds]);

  const handleToggleCompare = (pkg: AdvisoryPackage) => {
    const result = toggleComparePackageSelection(
      compareIds,
      pkg.id,
      MAX_COMPARE_PACKAGES
    );
    if (result.limitReached) {
      setCompareLimitNotice(
        `You can compare up to ${MAX_COMPARE_PACKAGES} packages at a time. Remove one to add "${pkg.name}".`
      );
      return;
    }
    setCompareLimitNotice(null);
    setCompareIds(result.nextIds);
    if (result.nextIds.length < 2) {
      setComparisonExpanded(false);
    }
  };

  const handleRemoveComparePackage = (packageId: string) => {
    setCompareLimitNotice(null);
    setCompareIds((prev) => {
      const next = prev.filter((id) => id !== packageId);
      if (next.length < 2) setComparisonExpanded(false);
      return next;
    });
  };

  const handleClearCompare = () => {
    setCompareIds([]);
    setComparisonExpanded(false);
    setCompareLimitNotice(null);
  };

  const handleJumpToComparison = () => {
    if (selectedComparePackages.length >= 2) {
      setComparisonExpanded(true);
    }
    requestAnimationFrame(() => {
      document
        .getElementById('package-comparison-panel')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handlePackageCta = (pkg: AdvisoryPackage, categoryName: string) => {
    if (pkg.ctaType === 'contact') {
      navigate('/contact');
      return;
    }
    if (pkg.ctaType === 'whatsapp') {
      const priceLabel = formatPackagePrice(pkg).primaryLabel;
      const waUrl = buildWhatsAppUrl(
        siteConfig.whatsappNumber || siteConfig.contactPhone,
        `Hello TiyaSo Advisory Consultation, I would like to enquire about ${pkg.name} (${categoryName} · ${priceLabel}).`
      );
      if (waUrl) {
        window.location.href = waUrl;
        return;
      }
    }
    if (pkg.ctaType === 'custom_link' && pkg.ctaCustomUrl && validateSafeUrl(pkg.ctaCustomUrl)) {
      if (pkg.ctaCustomUrl.startsWith('/')) {
        navigate(pkg.ctaCustomUrl as RoutePath);
      } else {
        window.location.href = pkg.ctaCustomUrl;
      }
      return;
    }
    setEnquiryPkg({ pkg, categoryName });
  };

  const waCustomUrl = buildWhatsAppUrl(
    siteConfig.whatsappNumber || siteConfig.contactPhone,
    'Hello TiyaSo Advisory Consultation, I would like a custom advisory proposal tailored to my organization.'
  );

  return (
    <div className="bg-slate-50 dark:bg-[#081021] min-h-screen pb-16">
      {/* Compact Deep Navy Hero */}
      <section
        data-testid="packages-hero-section"
        className="bg-[#061229] text-white border-b border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-5 lg:gap-8">
            <div className="space-y-1 sm:space-y-1.5 min-w-0">
              <p className="text-[11px] sm:text-xs font-semibold tracking-wide text-[#E0A82E]">
                {isHindi
                  ? t('packages.eyebrow')
                  : siteConfig.packagesPageEyebrow?.trim() || t('packages.eyebrow')}
              </p>
              <h1 className="font-serif text-xl sm:text-3xl lg:text-[32px] leading-tight text-white text-balance">
                {isHindi
                  ? t('packages.heading')
                  : siteConfig.packagesPageHeading?.trim() || t('packages.heading')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl line-clamp-2">
                {isHindi
                  ? t('packages.description')
                  : siteConfig.packagesPageDescription?.trim() ||
                    t('packages.description')}
              </p>
            </div>

            <div
              data-testid="packages-hero-actions"
              className="grid grid-cols-2 sm:flex sm:flex-nowrap items-center gap-2 sm:gap-3 shrink-0"
            >
              <button
                type="button"
                onClick={() => openBookingModal()}
                className="h-10 sm:h-11 px-3.5 sm:px-5 rounded-xl bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>{t('about.scheduleCall')}</span>
              </button>
              <a
                href={waCustomUrl || '/contact'}
                onClick={(e) => {
                  if (!waCustomUrl) {
                    e.preventDefault();
                    navigate('/contact');
                  }
                }}
                target={waCustomUrl ? '_blank' : undefined}
                rel={waCustomUrl ? 'noopener noreferrer' : undefined}
                className="h-10 sm:h-11 px-3.5 sm:px-5 rounded-xl border border-white/25 hover:border-[#E0A82E] bg-white/10 hover:bg-white/15 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                <span>
                  {totalPublishedPackages} {t('nav.packages')}
                </span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Category Tabs & View Mode Switcher */}
      <div className="sticky top-14 lg:top-16 z-30 bg-white/95 dark:bg-[#0B1528]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div
            ref={categoryTablistRef}
            role="tablist"
            aria-label="Consulting Package Categories"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 md:pb-0"
          >
            {publicCategories.map((cat, idx) => {
              const isSelected = activeCategory?.id === cat.id;
              return (
                <button
                  key={cat.id}
                  id={`packages-tab-${cat.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`packages-${cat.slug}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => handleCategoryTabClick(cat)}
                  onKeyDown={(e) => handleCategoryTabKeyDown(e, idx)}
                  className={`shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] shadow-sm'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <PackageIcon icon={cat.icon} className="w-4 h-4 shrink-0" />
                  <span>
                    {isHindi
                      ? cat.id === 'digital-india'
                        ? 'डिजिटल इंडिया'
                        : getVerticalCopy(cat.id).shortTitle
                      : cat.name}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {selectedComparePackages.length > 0 && (
              <button
                type="button"
                data-testid="sticky-compare-trigger"
                onClick={handleJumpToComparison}
                className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Scale className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">
                  Compare ({selectedComparePackages.length}/{MAX_COMPARE_PACKAGES})
                </span>
              </button>
            )}

            <button
              type="button"
              aria-pressed={viewMode === 'all'}
              onClick={() =>
                setViewMode((prev) => (prev === 'tabbed' ? 'all' : 'tabbed'))
              }
              className={`shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                viewMode === 'all'
                  ? 'border-[#C8921F] bg-[#C8921F]/10 text-[#9A6A0C] dark:text-[#E8BA4C]'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {viewMode === 'all'
                  ? t('packages.tabbedView')
                  : t('packages.allView')}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div
        id="packages-catalog"
        ref={catalogRef}
        className="scroll-mt-32 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 space-y-16"
      >
        {/* Interactive User-Selected Package Comparison Workbench (Up to 3 Packages) */}
        <PackageComparisonTable
          selectedPackages={selectedComparePackages}
          categories={packageCategories}
          isExpanded={comparisonExpanded}
          onToggleExpand={() => setComparisonExpanded((prev) => !prev)}
          onRemovePackage={handleRemoveComparePackage}
          onClearAll={handleClearCompare}
          onSelectCta={handlePackageCta}
          onViewDetails={(pkg, categoryName) => setDetailsPkg({ pkg, categoryName })}
          limitNotice={compareLimitNotice}
        />
        {packagesError && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200"
          >
            {packagesError}
          </div>
        )}

        {packagesLoading && packages.length === 0 ? (
          <PackagesCatalogSkeleton />
        ) : categoriesToRender.length === 0 ? (
          <div className="p-10 rounded-2xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 text-center space-y-3">
            <h2 className="text-lg font-semibold text-[#0B2559] dark:text-white">
              Packages Currently Being Updated
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
              Our advisory team is updating package configurations. Please book a
              consultation or reach out directly for a custom proposal.
            </p>
            <button
              type="button"
              onClick={() => openBookingModal()}
              className="px-5 py-2.5 rounded-xl bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-sm font-semibold"
            >
              Book Consultation
            </button>
          </div>
        ) : (
          categoriesToRender.map((category, catIdx) => {
            const catPackages = getPublicPackagesByCategory(packages, category.id);
            const verticalRoute = `/services/${category.slug}` as RoutePath;

            return (
              <section
                key={category.id}
                id={`packages-${category.slug}`}
                role={viewMode === 'tabbed' ? 'tabpanel' : undefined}
                aria-labelledby={
                  viewMode === 'tabbed'
                    ? `packages-tab-${category.id}`
                    : `cat-heading-${category.slug}`
                }
                className={
                  catIdx > 0
                    ? 'scroll-mt-36 pt-12 border-t border-slate-200 dark:border-slate-800 space-y-8'
                    : 'scroll-mt-36 space-y-8'
                }
              >
                {/* Category Editorial Header Band */}
                <FadeInUp className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-7">
                  <div className="lg:col-span-8 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#9A6A0C] dark:text-[#E8BA4C]">
                      <span>0{category.displayOrder}</span>
                      <span>·</span>
                      <span>{category.name}</span>
                    </div>
                    <h2
                      id={`cat-heading-${category.slug}`}
                      className="text-2xl sm:text-3xl font-semibold text-[#0B2559] dark:text-white tracking-tight"
                    >
                      {category.displayTitle}
                    </h2>
                    {category.subtitle && (
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        {category.subtitle}
                      </p>
                    )}
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
                      {category.description}
                    </p>
                    <div className="pt-1">
                      <a
                        href={verticalRoute}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(verticalRoute);
                        }}
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0B2559] dark:text-[#E8BA4C] hover:underline underline-offset-4"
                      >
                        <span>Explore full {category.name} consulting services</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </a>
                    </div>
                  </div>

                  {category.image && (
                    <div className="lg:col-span-4">
                      <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 aspect-[16/10] bg-slate-100 dark:bg-slate-900">
                        <ResponsiveImage
                          src={category.image}
                          alt={`${category.displayTitle} — TiyaSo Advisory Consultation`}
                          preset="card-half"
                          priority={catIdx === 0}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  )}
                </FadeInUp>

                {/* Package Cards Grid */}
                {catPackages.length === 0 ? (
                  <div className="p-8 rounded-2xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 text-center space-y-2">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      No published packages are currently active under{' '}
                      {category.displayTitle}.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        openBookingModal({
                          vertical:
                            category.slug === 'digital-india'
                              ? 'business-growth'
                              : category.slug,
                          serviceTitle:
                            category.slug === 'digital-india'
                              ? 'Digital India — Complete Setup Proposal'
                              : undefined,
                        })
                      }
                      className="text-xs font-semibold text-[#0B2559] dark:text-[#E8BA4C] underline underline-offset-4"
                    >
                      Request a custom {category.name} proposal
                    </button>
                  </div>
                ) : (
                  <div
                    className={
                      catPackages.length === 1
                        ? 'grid grid-cols-1 max-w-xl mx-auto gap-6 items-stretch'
                        : catPackages.length === 2 || catPackages.length === 4
                          ? 'grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-7 items-stretch'
                          : 'grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch'
                    }
                  >
                    {catPackages.map((pkg, pkgIdx) => {
                      const isSelected = compareIds.includes(pkg.id);
                      const isLimitFull =
                        compareIds.length >= MAX_COMPARE_PACKAGES && !isSelected;
                      return (
                        <FadeInUp
                          key={pkg.id}
                          delay={getStaggerDelay(pkgIdx, 0.08)}
                          className="flex flex-col"
                        >
                          <PackageCard
                            pkg={pkg}
                            categoryName={category.name}
                            isSelectedForCompare={isSelected}
                            compareDisabled={isLimitFull}
                            onToggleCompare={handleToggleCompare}
                            onSelectCta={(selected) =>
                              handlePackageCta(selected, category.name)
                            }
                            onViewDetails={(selected) =>
                              setDetailsPkg({ pkg: selected, categoryName: category.name })
                            }
                          />
                        </FadeInUp>
                      );
                    })}
                  </div>
                )}

                {/* Side-by-Side 3-Tier Comparison Matrix */}
                {catPackages.length >= 2 && (
                  <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                    <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-[#0B2559] dark:text-white">
                          Compare {category.displayTitle} Side by Side
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Quick executive comparison of scope, timelines, and key deliverables.
                        </p>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[640px]">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-[#0B1528] border-b border-slate-200 dark:border-slate-800 text-xs">
                            <th scope="col" className="py-3.5 px-5 font-semibold text-slate-600 dark:text-slate-300 w-[26%]">
                              Comparison Area
                            </th>
                            {catPackages.map((pkg) => (
                              <th
                                key={pkg.id}
                                scope="col"
                                className="py-3.5 px-4 font-semibold text-[#0B2559] dark:text-white"
                              >
                                <div className="flex flex-col gap-0.5">
                                  <span>{pkg.name}</span>
                                  {pkg.badgeText && (
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[#9A6A0C] dark:text-[#E8BA4C]">
                                      {pkg.badgeText}
                                    </span>
                                  )}
                                </div>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs sm:text-[13px]">
                          <tr>
                            <th scope="row" className="py-3.5 px-5 font-medium text-slate-700 dark:text-slate-300 text-left">
                              Pricing Structure
                            </th>
                            {catPackages.map((pkg) => {
                              const formatted = formatPackagePrice(pkg);
                              return (
                                <td
                                  key={pkg.id}
                                  className="py-3.5 px-4 font-semibold text-[#0B2559] dark:text-white tabular-nums"
                                >
                                  {formatted.primaryLabel}
                                  {formatted.discountBadge && (
                                    <span className="ml-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                                      {formatted.discountBadge}
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>

                          <tr>
                            <th scope="row" className="py-3.5 px-5 font-medium text-slate-700 dark:text-slate-300 text-left">
                              Typical Timeline
                            </th>
                            {catPackages.map((pkg) => (
                              <td
                                key={pkg.id}
                                className="py-3.5 px-4 text-slate-600 dark:text-slate-300"
                              >
                                {pkg.duration || 'Custom schedule'}
                              </td>
                            ))}
                          </tr>

                          <tr>
                            <th scope="row" className="py-3.5 px-5 font-medium text-slate-700 dark:text-slate-300 align-top text-left">
                              Core Deliverables
                            </th>
                            {catPackages.map((pkg) => (
                              <td
                                key={pkg.id}
                                className="py-3.5 px-4 text-slate-700 dark:text-slate-300 align-top"
                              >
                                <ul className="space-y-1.5">
                                  {pkg.features.slice(0, 8).map((f) => (
                                    <li key={f.id} className="flex items-start gap-1.5">
                                      <Check
                                        className="w-3.5 h-3.5 text-[#C8921F] shrink-0 mt-0.5"
                                        aria-hidden="true"
                                      />
                                      <span>{f.text}</span>
                                    </li>
                                  ))}
                                  {pkg.features.length > 8 && (
                                    <li className="text-[11px] font-medium text-[#9A6A0C] dark:text-[#E8BA4C] pt-0.5">
                                      +{pkg.features.length - 8} more deliverables included
                                    </li>
                                  )}
                                </ul>
                              </td>
                            ))}
                          </tr>

                          <tr>
                            <th scope="row" className="py-3.5 px-5 font-medium text-slate-700 dark:text-slate-300 align-top text-left">
                              Additional Benefits
                            </th>
                            {catPackages.map((pkg) => (
                              <td
                                key={pkg.id}
                                className="py-3.5 px-4 text-slate-600 dark:text-slate-300 align-top"
                              >
                                {pkg.additionalBenefits.length > 0 ? (
                                  <ul className="space-y-1">
                                    {pkg.additionalBenefits.map((b, idx) => (
                                      <li key={`${pkg.id}-cmp-b-${idx}`}>· {b}</li>
                                    ))}
                                  </ul>
                                ) : (
                                  <span className="text-slate-400">Standard advisory desk</span>
                                )}
                              </td>
                            ))}
                          </tr>

                          <tr className="bg-slate-50/70 dark:bg-[#0B1528]/60">
                            <th scope="row" className="py-3.5 px-5 font-medium text-slate-700 dark:text-slate-300 text-left">
                              Action
                            </th>
                            {catPackages.map((pkg) => (
                              <td key={pkg.id} className="py-3.5 px-4">
                                <button
                                  type="button"
                                  onClick={() => handlePackageCta(pkg, category.name)}
                                  className="px-3.5 py-2 rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-xs font-semibold transition-colors whitespace-nowrap"
                                >
                                  {pkg.ctaText || 'Get This Package'}
                                </button>
                              </td>
                            ))}
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </section>
            );
          })
        )}

        {/* Custom Enterprise Advisory & Cross-Vertical Links Band */}
        <FadeInUp
          as="section"
          className="rounded-2xl bg-[#061229] text-white p-6 sm:p-10 border border-slate-800 space-y-8"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E8BA4C]">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Tailored Consulting Engagements</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                Need a Custom Multi-Vertical Proposal?
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                Every enterprise, nonprofit, preschool, and constituency has
                distinct operational priorities. Speak directly with our senior
                partners at Tiyaso Pvt Ltd for a custom scope and milestone
                schedule.
              </p>
            </div>

            <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-2.5">
              <button
                type="button"
                onClick={() => openBookingModal()}
                className="min-h-[46px] px-5 py-3 rounded-xl bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <CalendarPlus className="w-4 h-4" aria-hidden="true" />
                <span>{t('nav.bookConsultation')}</span>
              </button>
              <div className="grid grid-cols-2 gap-2">
                {waCustomUrl && (
                  <a
                    href={waCustomUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#E8BA4C]" aria-hidden="true" />
                    <span>{t('contact.whatsapp')}</span>
                  </a>
                )}
                <a
                  href={`tel:${siteConfig.contactPhone.replace(/[^+\d]/g, '')}`}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5 text-[#E8BA4C]" aria-hidden="true" />
                  <span>{t('contact.callDesk')}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Internal Links to All 5 Service Pages for SEO & Discovery */}
          <div className="pt-6 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {publicCategories.map((cat) => {
              const target = `/services/${cat.slug}` as RoutePath;
              return (
                <a
                  key={cat.id}
                  href={target}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(target);
                  }}
                  className="p-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {cat.name} Services
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      Full practice catalog
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#E8BA4C] shrink-0" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        </FadeInUp>
      </div>

      {/* Modals */}
      <PackageDetailsModal
        pkg={detailsPkg?.pkg ?? null}
        categoryName={detailsPkg?.categoryName ?? ''}
        onClose={() => setDetailsPkg(null)}
        onEnquire={(selected) =>
          setEnquiryPkg({
            pkg: selected,
            categoryName: detailsPkg?.categoryName ?? '',
          })
        }
      />

      <PackageEnquiryModal
        pkg={enquiryPkg?.pkg ?? null}
        categoryName={enquiryPkg?.categoryName ?? ''}
        onClose={() => setEnquiryPkg(null)}
      />
    </div>
  );
}
