import { Suspense, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Search,
} from 'lucide-react';
import { DIGITAL_INDIA_HERO_IMAGE, DIGITAL_INDIA_SETUPS } from '../data/digitalIndiaSetups';
import { focusChildBySelector, resolveRovingIndex } from '../utils/a11y';
import { HomeFeaturedPackages } from '../components/HomeFeaturedPackages';
import {
  LatestInsightsSkeleton,
  TestimonialCarouselSkeleton,
} from '../components/HomeSkeletons';
import {
  FadeInUp,
  FeatureCardMotion,
  SectionHeaderReveal,
  StaggerCardGrid,
  getStaggerDelay,
} from '../components/MotionPrimitives';
import { HeroImageLoader } from '../components/HeroImageLoader';
import { ResponsiveImage } from '../components/ResponsiveImage';
import { StatsCounter } from '../components/StatsCounter';
import { TrustBar } from '../components/TrustBar';
import { useAdvisory } from '../context/AdvisoryContext';
import { useLanguage } from '../context/LanguageContext';
import { HERO_SLIDES, VERTICAL_LIST } from '../data/catalog';
import type { RoutePath, VerticalSlug } from '../types/advisory';
import { TestimonialCarouselLazy } from '../utils/lazyChunks';

const TestimonialCarousel = TestimonialCarouselLazy.Component;

export function HomePage() {
  const {
    navigate,
    openBookingModal,
    setSearchOpen,
    services,
    servicesLoading,
    blogPosts,
    blogPostsLoading,
    siteConfig,
  } = useAdvisory();
  const { t, isHindi, getVerticalCopy, getHeroSlideCopy } = useLanguage();

  const [slideIdx, setSlideIdx] = useState(0);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const heroTablistRef = useRef<HTMLDivElement | null>(null);

  const isPaused = hoverPaused || focusPaused || userPaused;

  const digitalIndiaSlide = {
    id: 'digital-india',
    vertical: 'business-growth' as VerticalSlug,
    href: '/services/digital-india' as RoutePath,
    shortTitle: isHindi ? 'डिजिटल इंडिया' : 'Digital India',
    subLabel: isHindi
      ? `${DIGITAL_INDIA_SETUPS.length} कम्पलीट सेटअप`
      : `${DIGITAL_INDIA_SETUPS.length} Complete Setups`,
    kicker: isHindi
      ? 'डिजिटल इंडिया · कम्पलीट सेटअप'
      : 'Digital India · With Complete Setup',
    headline: isHindi
      ? 'डिजिटल क्लासरूम, स्टूडियो, कंप्यूटर लैब और 3D पैनल सेटअप'
      : 'Digital Classrooms, Studios, Bulk Computer Labs & 3D Panels',
    description: isHindi
      ? 'स्कूल, कॉलेज, कोचिंग, ऑफिस और क्रिएटर्स के लिए हार्डवेयर, इंस्टॉलेशन, नेटवर्किंग और ट्रेनिंग सहित कम्पलीट टर्नकी सेटअप।'
      : 'Complete turnkey setup for smart classrooms, video conference rooms, creator teaching studios, bulk computer labs, digital ad boards & 3D building panels.',
    primaryCta: isHindi ? 'फ्री साइट सर्वे बुक करें' : 'Book Site Survey',
    secondaryCta: isHindi ? 'डिजिटल इंडिया देखें' : 'Explore Digital India',
    image: DIGITAL_INDIA_HERO_IMAGE,
    imageAlt:
      'Modern Digital India smart classroom and turnkey digital infrastructure setup by TiyaSo Advisory',
    serviceTitle: 'Digital India — Complete Setup Consultation',
    isCustomPage: true,
  };

  const heroSlideCount = HERO_SLIDES.length + 1;
  const isCustomDigitalSlide = slideIdx === HERO_SLIDES.length;

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % heroSlideCount);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [isPaused, heroSlideCount]);

  const currentBaseSlide = HERO_SLIDES[Math.min(slideIdx, HERO_SLIDES.length - 1)];
  const nextBaseSlide = HERO_SLIDES[(slideIdx + 1) % HERO_SLIDES.length];
  const localizedSlide = isCustomDigitalSlide
    ? null
    : getHeroSlideCopy(currentBaseSlide.id);
  const currentSlide = isCustomDigitalSlide ? digitalIndiaSlide : currentBaseSlide;
  const activeServices = services.filter((s) => s.active);
  const latestPosts = blogPosts.filter((p) => p.published).slice(0, 3);

  const countByVertical = (slug: VerticalSlug) =>
    activeServices.filter((s) => s.vertical === slug).length;

  const handleHeroTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const result = resolveRovingIndex({
      key: e.key,
      currentIndex: idx,
      count: heroSlideCount,
      orientation: 'horizontal',
    });
    if (!result.handled) return;
    e.preventDefault();
    setSlideIdx(result.nextIndex);
    focusChildBySelector(heroTablistRef.current, '[role="tab"]', result.nextIndex);
  };

  return (
    <div className="bg-slate-50 dark:bg-[#081021] overflow-x-clip">
      {/* 1. Hero Section Slider */}
      <section
        aria-roledescription="carousel"
        aria-label="Featured Advisory Verticals Slider"
        onMouseEnter={() => setHoverPaused(true)}
        onMouseLeave={() => setHoverPaused(false)}
        onFocusCapture={() => setFocusPaused(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setFocusPaused(false);
          }
        }}
        className="relative bg-[#061229] text-white overflow-hidden"
      >
        <div className="relative min-h-[340px] sm:min-h-[420px] lg:min-h-[470px] flex items-center">
          <div className="absolute inset-0">
            {isCustomDigitalSlide ? (
              <img
                key={digitalIndiaSlide.id}
                src={digitalIndiaSlide.image}
                alt={digitalIndiaSlide.imageAlt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center transition-opacity duration-500"
              />
            ) : (
              <HeroImageLoader
                key={currentBaseSlide.id}
                src={currentBaseSlide.image}
                nextSrc={nextBaseSlide.image}
                alt={currentBaseSlide.imageAlt}
                fallbackTitle={currentBaseSlide.kicker}
                preset="hero"
                width={1376}
                height={768}
                className="w-full h-full object-cover object-center transition-opacity duration-500"
              />
            )}
            <div
              className="absolute inset-0 bg-gradient-to-b sm:bg-gradient-to-r from-[#061229]/95 via-[#061229]/85 to-[#061229]/55 sm:to-[#061229]/45"
              aria-hidden="true"
            />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-9 lg:py-12">
            <div
              id="hero-slide-panel"
              role="tabpanel"
              aria-roledescription="slide"
              aria-labelledby={`hero-slide-tab-${currentSlide.id}`}
              aria-live={isPaused ? 'polite' : 'off'}
              className="max-w-3xl space-y-3 sm:space-y-4"
            >
              <span className="sr-only">
                Slide {slideIdx + 1} of {heroSlideCount}:{' '}
                {localizedSlide?.headline ?? currentSlide.headline}
              </span>
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-sm font-medium text-[#F0C466]">
                <span>{localizedSlide?.kicker ?? currentSlide.kicker}</span>
                <span aria-hidden="true">·</span>
                <span className="text-slate-300">{siteConfig.poweredBy}</span>
              </div>

              <h1 className="max-w-3xl text-[1.4rem] leading-[1.2] sm:text-[2.15rem] lg:text-[2.75rem] font-semibold sm:leading-[1.15] tracking-tight text-white text-balance">
                {localizedSlide?.headline ?? currentSlide.headline}
              </h1>

              <p className="text-[13.5px] sm:text-base lg:text-lg text-slate-200 leading-relaxed max-w-2xl">
                {localizedSlide?.description ?? currentSlide.description}
              </p>

              <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2">
                <button
                  type="button"
                  onClick={() =>
                    openBookingModal(
                      isCustomDigitalSlide
                        ? {
                            vertical: 'business-growth',
                            serviceTitle: digitalIndiaSlide.serviceTitle,
                          }
                        : { vertical: currentBaseSlide.vertical }
                    )
                  }
                  className="inline-flex items-center justify-center gap-2 h-12 sm:h-auto px-5 sm:px-6 sm:py-3 rounded-xl sm:rounded-lg bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] font-semibold text-sm transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Calendar className="w-4 h-4" aria-hidden="true" />
                  <span>{localizedSlide?.primaryCta ?? currentSlide.primaryCta}</span>
                </button>

                <a
                  href={
                    isCustomDigitalSlide
                      ? digitalIndiaSlide.href
                      : `/services/${currentBaseSlide.vertical}`
                  }
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(
                      isCustomDigitalSlide
                        ? digitalIndiaSlide.href
                        : (`/services/${currentBaseSlide.vertical}` as RoutePath)
                    );
                  }}
                  className="inline-flex items-center justify-center gap-2 h-11 sm:h-auto px-5 sm:py-3 rounded-xl sm:rounded-lg border border-white/30 hover:border-white/60 bg-white/5 hover:bg-white/10 text-white font-medium text-sm transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  <span>{localizedSlide?.secondaryCta ?? currentSlide.secondaryCta}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Slider Controls Bar */}
            <div className="mt-5 sm:mt-8 pt-3.5 sm:pt-5 border-t border-white/15 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
              <div
                ref={heroTablistRef}
                role="tablist"
                aria-label="Hero slide selector"
                className="flex w-full overflow-x-auto no-scrollbar snap-x gap-2 sm:grid sm:grid-cols-5 flex-1 max-w-4xl"
              >
                {HERO_SLIDES.map((slide, idx) => {
                  const active = idx === slideIdx;
                  const meta = VERTICAL_LIST.find((v) => v.slug === slide.vertical);
                  const localizedMeta = meta ? getVerticalCopy(meta.slug) : null;
                  const liveCount = countByVertical(slide.vertical);
                  return (
                    <button
                      key={slide.id}
                      id={`hero-slide-tab-${slide.id}`}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-controls="hero-slide-panel"
                      tabIndex={active ? 0 : -1}
                      onClick={() => setSlideIdx(idx)}
                      onKeyDown={(e) => handleHeroTabKeyDown(e, idx)}
                      className={`min-w-[148px] sm:min-w-0 shrink-0 snap-start text-left px-3 py-2.5 rounded-xl sm:rounded-lg transition-colors border cursor-pointer ${
                        active
                          ? 'bg-white/15 border-[#E0A82E] text-white'
                          : 'bg-white/[0.03] sm:bg-transparent border-white/15 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      <div className="text-xs font-semibold whitespace-nowrap truncate">
                        {meta
                          ? `${String(idx + 1).padStart(2, '0')} · ${localizedMeta?.shortTitle ?? meta.shortTitle}`
                          : slide.kicker}
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums whitespace-nowrap">
                        {servicesLoading && activeServices.length === 0 ? (
                          <span
                            aria-hidden="true"
                            className="inline-block h-3 w-16 rounded tiyaso-shimmer-navy align-middle"
                          />
                        ) : (
                          t('home.servicesCount', { count: liveCount })
                        )}
                      </div>
                    </button>
                  );
                })}
                <button
                  key={digitalIndiaSlide.id}
                  id={`hero-slide-tab-${digitalIndiaSlide.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isCustomDigitalSlide}
                  aria-controls="hero-slide-panel"
                  tabIndex={isCustomDigitalSlide ? 0 : -1}
                  onClick={() => setSlideIdx(HERO_SLIDES.length)}
                  onKeyDown={(e) => handleHeroTabKeyDown(e, HERO_SLIDES.length)}
                  className={`min-w-[148px] sm:min-w-0 shrink-0 snap-start text-left px-3 py-2.5 rounded-xl sm:rounded-lg transition-colors border cursor-pointer ${
                    isCustomDigitalSlide
                      ? 'bg-white/15 border-[#E0A82E] text-white'
                      : 'bg-white/[0.03] sm:bg-transparent border-white/15 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <div className="text-xs font-semibold whitespace-nowrap truncate">
                    {`${String(HERO_SLIDES.length + 1).padStart(2, '0')} · ${digitalIndiaSlide.shortTitle}`}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums whitespace-nowrap">
                    {digitalIndiaSlide.subLabel}
                  </div>
                </button>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setUserPaused((prev) => !prev)}
                  aria-pressed={userPaused}
                  aria-label={
                    userPaused
                      ? 'Resume automatic slide rotation'
                      : 'Pause automatic slide rotation'
                  }
                  title={userPaused ? 'Resume slider' : 'Pause slider'}
                  className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-white/25 hover:bg-white/10 text-white transition-colors"
                >
                  {userPaused ? (
                    <Play className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Pause className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSlideIdx(
                      (prev) => (prev - 1 + heroSlideCount) % heroSlideCount
                    )
                  }
                  aria-label="Previous featured slide"
                  className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-white/25 hover:bg-white/10 text-white transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSlideIdx((prev) => (prev + 1) % heroSlideCount)
                  }
                  aria-label="Next featured slide"
                  className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-white/25 hover:bg-white/10 text-white transition-colors"
                >
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 1.5 Monochrome Institutional Accreditation & Compliance Trust Bar */}
      <TrustBar />

      {/* Full-width Key Figures & Quick Search Bar */}
      <section className="bg-white dark:bg-[#0F1B33] border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <StaggerCardGrid
            stagger={0.06}
            className="grid grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-6 items-stretch lg:items-center"
          >
            <FeatureCardMotion
              as="div"
              inStaggerGroup
              hoverLift={false}
              className="p-2.5 sm:p-0 rounded-xl sm:rounded-none bg-slate-50 dark:bg-slate-900/70 sm:bg-transparent sm:dark:bg-transparent border sm:border-0 border-slate-200/70 dark:border-slate-800"
            >
              <div className="text-lg sm:text-2xl font-semibold text-[#0B2559] dark:text-[#E0A82E] font-mono tabular-nums">
                {servicesLoading && activeServices.length === 0 ? (
                  <span
                    aria-hidden="true"
                    className="inline-block h-6 sm:h-7 w-12 rounded tiyaso-shimmer align-middle"
                  />
                ) : (
                  `${activeServices.length}+`
                )}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                {t('home.advisoryServices')}
              </div>
            </FeatureCardMotion>
            <FeatureCardMotion
              as="div"
              inStaggerGroup
              hoverLift={false}
              className="p-2.5 sm:p-0 rounded-xl sm:rounded-none bg-slate-50 dark:bg-slate-900/70 sm:bg-transparent sm:dark:bg-transparent border sm:border-0 border-slate-200/70 dark:border-slate-800"
            >
              <div className="text-lg sm:text-2xl font-semibold text-[#0B2559] dark:text-[#E0A82E] font-mono tabular-nums">
                {t('home.fourUnits')}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                {t('home.coreVerticals')}
              </div>
            </FeatureCardMotion>
            <FeatureCardMotion
              as="div"
              inStaggerGroup
              hoverLift={false}
              className="p-2.5 sm:p-0 rounded-xl sm:rounded-none bg-slate-50 dark:bg-slate-900/70 sm:bg-transparent sm:dark:bg-transparent border sm:border-0 border-slate-200/70 dark:border-slate-800"
            >
              <div className="text-lg sm:text-2xl font-semibold text-[#0B2559] dark:text-[#E0A82E] font-mono tabular-nums">
                {t('home.twentyFourHrs')}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                {t('home.responseSla')}
              </div>
            </FeatureCardMotion>
            <FeatureCardMotion
              as="div"
              inStaggerGroup
              hoverLift={false}
              className="col-span-3 lg:col-span-1"
            >
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="w-full h-11 sm:h-auto flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl sm:rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-300 hover:border-[#C8921F] active:scale-[0.99] transition-all"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t('home.searchPlaceholder')}</span>
                </span>
                <span className="hidden sm:inline font-mono text-[11px] text-slate-400 shrink-0">
                  Ctrl K
                </span>
              </button>
            </FeatureCardMotion>
          </StaggerCardGrid>
        </div>
      </section>

      {/* 2. Four Core Business Verticals */}
      <section className="cv-auto max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20">
        <SectionHeaderReveal className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-10">
          <div className="max-w-2xl space-y-1.5 sm:space-y-2">
            <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
              {t('home.verticalsEyebrow')}
            </p>
            <h2 className="text-2xl sm:text-4xl font-semibold text-[#0B2559] dark:text-white tracking-tight">
              {t('home.verticalsHeading')}
            </h2>
          </div>
          <a
            href="/services"
            onClick={(e) => {
              e.preventDefault();
              navigate('/services');
            }}
            className="self-start md:self-auto inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline whitespace-nowrap shrink-0 py-1"
          >
            <span>{t('home.viewFullDirectory')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </SectionHeaderReveal>

        <StaggerCardGrid
          stagger={0.09}
          className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8"
        >
          {VERTICAL_LIST.map((vertical) => {
            const count = countByVertical(vertical.slug);
            const localizedVertical = getVerticalCopy(vertical.slug);
            return (
              <FeatureCardMotion
                as="article"
                key={vertical.slug}
                inStaggerGroup
                hoverLift
                className="group bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl overflow-hidden flex flex-col shadow-xs sm:shadow-none transition-colors"
              >
                <div className="aspect-[16/9] overflow-hidden bg-slate-900 relative">
                  <ResponsiveImage
                    src={vertical.heroImage}
                    alt={vertical.heroAlt}
                    fallbackTitle={vertical.title}
                    preset="card-half"
                    width={880}
                    height={491}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />

                  {/* Hover / Keyboard-Focus 'Book Now' CTA Reveal Overlay */}
                  <div
                    className="hidden sm:flex absolute inset-0 items-end justify-between gap-3 p-5 bg-gradient-to-t from-[#061229]/90 via-[#061229]/35 to-transparent opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 ease-out"
                  >
                    <div className="min-w-0 translate-y-2 group-hover:translate-y-0 group-focus-within:translate-y-0 transition-transform duration-200 ease-out">
                      <p className="text-[11px] font-medium text-[#F0C466] tracking-wide">
                        {localizedVertical.shortTitle} · 1-on-1 Advisory Desk
                      </p>
                      <p className="text-xs text-slate-200 truncate">
                        Start directly with a vertical specialist
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        openBookingModal({ vertical: vertical.slug })
                      }
                      aria-label={`Book Now for ${localizedVertical.shortTitle}`}
                      className="translate-y-2 group-hover:translate-y-0 group-focus-within:translate-y-0 transition-all duration-200 ease-out inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] font-semibold text-xs sm:text-sm shadow-md active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Book Now</span>
                    </button>
                  </div>
                </div>
                <div className="p-4 sm:p-8 flex-1 flex flex-col justify-between space-y-4 sm:space-y-6">
                  <div className="space-y-2 sm:space-y-3">
                    <div className="flex items-center gap-2 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-semibold text-[#A37010] dark:text-[#E0A82E]">
                        {t('home.verticalIndex', { index: vertical.indexLabel })}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {servicesLoading && activeServices.length === 0 ? (
                          <span
                            aria-hidden="true"
                            className="inline-block h-3 w-16 rounded tiyaso-shimmer align-middle"
                          />
                        ) : (
                          t('home.servicesCount', { count })
                        )}
                      </span>
                    </div>

                    <h3 className="text-lg sm:text-2xl font-editorial font-semibold text-[#0B2559] dark:text-white leading-snug">
                      {localizedVertical.title}
                    </h3>

                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 leading-snug">
                      {isHindi ? vertical.title : vertical.hindiSubtitle}
                    </p>

                    <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {localizedVertical.description}
                    </p>

                    <ul className="pt-1 sm:pt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                      {vertical.highlights.map((hl) => (
                        <li key={hl} className="flex items-start gap-2">
                          <span
                            className="text-[#C8921F] font-bold leading-4"
                            aria-hidden="true"
                          >
                            —
                          </span>
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3.5 sm:pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                    <div className="flex flex-wrap items-center gap-3 sm:gap-4">
                      <a
                        href={`/services/${vertical.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/services/${vertical.slug}` as RoutePath);
                        }}
                        className="min-h-[40px] sm:min-h-0 px-3 sm:px-0 rounded-xl sm:rounded-none bg-slate-100 dark:bg-slate-800/80 sm:bg-transparent sm:dark:bg-transparent inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0B2559] dark:text-[#E0A82E] sm:hover:underline active:scale-[0.98] transition-transform whitespace-nowrap shrink-0"
                      >
                        <span>
                          {t('home.explorePrefix', {
                            name: localizedVertical.shortTitle,
                          })}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                      </a>

                      <a
                        href={`/packages#${vertical.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate('/packages', vertical.slug);
                        }}
                        className="min-h-[40px] sm:min-h-0 px-3 sm:px-0 rounded-xl sm:rounded-none bg-amber-50 dark:bg-amber-950/30 sm:bg-transparent sm:dark:bg-transparent inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#A37010] dark:text-[#E0A82E] sm:hover:underline active:scale-[0.98] transition-transform whitespace-nowrap shrink-0"
                      >
                        <span>{t('home.viewPackages')}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        openBookingModal({ vertical: vertical.slug })
                      }
                      className="sm:hidden min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] inline-flex items-center gap-1.5 active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
                    >
                      <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Book Now</span>
                    </button>
                  </div>
                </div>
              </FeatureCardMotion>
            );
          })}

          {/* 05. Featured Full-Width Card — Digital India (Complete Turnkey Setup) */}
          <FeatureCardMotion
            as="article"
            inStaggerGroup
            hoverLift
            className="md:col-span-2 group bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 hover:border-[#C8921F] dark:hover:border-[#E0A82E] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch shadow-xs sm:shadow-none transition-colors"
          >
            <div className="lg:col-span-6 aspect-[16/9] lg:aspect-auto lg:min-h-[340px] overflow-hidden bg-slate-900 relative">
              <img
                src={DIGITAL_INDIA_HERO_IMAGE}
                alt="Digital India complete turnkey setup by TiyaSo Advisory including smart classroom, studio, conference room, bulk computer lab, digital ad board, and 3D building panel"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />

              {/* Hover / Keyboard-Focus 'Book Now' CTA Reveal Overlay */}
              <div className="hidden sm:flex absolute inset-0 items-end justify-between gap-3 p-5 bg-gradient-to-t from-[#061229]/90 via-[#061229]/35 to-transparent opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 ease-out">
                <div className="min-w-0 translate-y-2 group-hover:translate-y-0 group-focus-within:translate-y-0 transition-transform duration-200 ease-out">
                  <p className="text-[11px] font-medium text-[#F0C466] tracking-wide">
                    Digital India · With Complete Setup
                  </p>
                  <p className="text-xs text-slate-200 truncate">
                    Free site survey &amp; turnkey BOQ estimate
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    openBookingModal({
                      vertical: 'business-growth',
                      serviceTitle: 'Digital India — Complete Setup Consultation',
                    })
                  }
                  aria-label="Book Site Survey for Digital India"
                  className="translate-y-2 group-hover:translate-y-0 group-focus-within:translate-y-0 transition-all duration-200 ease-out inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] font-semibold text-xs sm:text-sm shadow-md active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
                >
                  <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Book Site Survey</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 p-4 sm:p-8 flex flex-col justify-between space-y-4 sm:space-y-6">
              <div className="space-y-2 sm:space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-semibold text-[#A37010] dark:text-[#E0A82E]">
                    {t('home.verticalIndex', { index: '05' })}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {isHindi
                      ? `${DIGITAL_INDIA_SETUPS.length} कम्पलीट सेटअप`
                      : `${DIGITAL_INDIA_SETUPS.length} Complete Setups`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#0B2559] dark:text-slate-200">
                    {isHindi ? 'कम्पलीट सेटअप सहित' : 'Featured Division'}
                  </span>
                </div>

                <h3 className="text-lg sm:text-2xl font-editorial font-semibold text-[#0B2559] dark:text-white leading-snug">
                  {isHindi
                    ? 'डिजिटल इंडिया — कम्पलीट टर्नकी सेटअप'
                    : 'Digital India — Complete Turnkey Setup'}
                </h3>

                <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 leading-snug">
                  {isHindi
                    ? 'Digital India — Complete Turnkey Setup'
                    : 'स्कूल, कॉलेज, कोचिंग, ऑफिस एवं क्रिएटर्स के लिए कम्पलीट डिजिटल सेटअप'}
                </p>

                <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isHindi
                    ? 'हार्डवेयर सप्लाई, नेटवर्किंग, एकॉस्टिक व लाइटिंग फिटिंग, इंस्टॉलेशन और स्टाफ ट्रेनिंग के साथ 6 सम्पूर्ण डिजिटल इन्फ्रास्ट्रक्चर समाधान।'
                    : 'End-to-end hardware supply, mounting, LAN networking, acoustic & lighting integration, software configuration, and staff training across six turnkey solutions.'}
                </p>

                <ul className="pt-1 sm:pt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {DIGITAL_INDIA_SETUPS.map((setup) => (
                    <li key={setup.id} className="flex items-start gap-2">
                      <span
                        className="text-[#C8921F] font-bold leading-4 font-mono"
                        aria-hidden="true"
                      >
                        {setup.number}.
                      </span>
                      <span>{setup.shortLabel}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3.5 sm:pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
                <a
                  href="/services/digital-india"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/services/digital-india');
                  }}
                  className="min-h-[40px] sm:min-h-0 px-3 sm:px-0 rounded-xl sm:rounded-none bg-slate-100 dark:bg-slate-800/80 sm:bg-transparent sm:dark:bg-transparent inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0B2559] dark:text-[#E0A82E] sm:hover:underline active:scale-[0.98] transition-transform whitespace-nowrap shrink-0"
                >
                  <span>
                    {isHindi
                      ? 'डिजिटल इंडिया देखें'
                      : 'Explore Digital India'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() =>
                    openBookingModal({
                      vertical: 'business-growth',
                      serviceTitle: 'Digital India — Complete Setup Consultation',
                    })
                  }
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold rounded-xl bg-[#0B2559] hover:bg-[#123370] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] inline-flex items-center gap-1.5 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{isHindi ? 'साइट सर्वे बुक करें' : 'Book Site Survey'}</span>
                </button>
              </div>
            </div>
          </FeatureCardMotion>
        </StaggerCardGrid>
      </section>

      {/* 2.5 Featured 3-Tier Service Packages Showcase -> Redirects to /packages */}
      <HomeFeaturedPackages />

      {/* 2.75 Animated Advisory KPI Stats Counter */}
      <StatsCounter />

      {/* 3. Swipeable Client Testimonials & Measurable Proof (Lazy-loaded to defer motion chunk off LCP) */}
      <div className="cv-auto">
        <Suspense fallback={<TestimonialCarouselSkeleton showVerticalFilter />}>
          <TestimonialCarousel
            showVerticalFilter
            interleaveVerticals
            autoPlayMs={6000}
          />
        </Suspense>
      </div>

      {/* 4. Latest Advisory Insights */}
      <section className="cv-auto max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20">
        <SectionHeaderReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4 mb-6 sm:mb-10">
          <div className="space-y-1.5 sm:space-y-2">
            <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
              {t('home.insightsEyebrow')}
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#0B2559] dark:text-white tracking-tight">
              {t('home.insightsHeading')}
            </h2>
          </div>
          <a
            href="/blog"
            onClick={(e) => {
              e.preventDefault();
              navigate('/blog');
            }}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline whitespace-nowrap shrink-0 py-1"
          >
            <span>{t('home.allArticles')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </SectionHeaderReveal>

        {blogPostsLoading && latestPosts.length === 0 ? (
          <LatestInsightsSkeleton count={3} />
        ) : (
          <div className="flex overflow-x-auto no-scrollbar snap-x snap-mandatory gap-3.5 -mx-4 px-4 pb-1 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:mx-0 md:px-0 md:pb-0">
            {latestPosts.map((post, idx) => (
              <FeatureCardMotion
                as="article"
                key={post.id}
                delay={getStaggerDelay(idx, 0.085)}
                hoverLift
                className="group w-[82vw] max-w-[320px] shrink-0 snap-start md:w-auto md:max-w-none bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 rounded-2xl sm:rounded-xl overflow-hidden flex flex-col transition-colors"
              >
                <div className="aspect-[16/10] bg-slate-900 overflow-hidden">
                  <ResponsiveImage
                    src={post.coverImage}
                    alt={post.coverAlt || post.title}
                    fallbackTitle={post.category}
                    preset="card-third"
                    width={880}
                    height={491}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 sm:p-6 flex-1 flex flex-col justify-between space-y-3.5 sm:space-y-4">
                  <div className="space-y-2">
                    <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                      <span>{post.category}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">
                        {new Date(post.publishedAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>
                        {t('home.minRead', { minutes: post.readTimeMinutes })}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white leading-snug">
                      <a
                        href={`/blog/${post.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/blog/${post.slug}` as RoutePath);
                        }}
                        className="hover:text-[#0B2559] dark:hover:text-[#E0A82E] transition-colors"
                      >
                        {post.title}
                      </a>
                    </h3>
                    <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-3">
                      {post.excerpt}
                    </p>
                  </div>
                  <a
                    href={`/blog/${post.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/blog/${post.slug}` as RoutePath);
                    }}
                    className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline py-1"
                  >
                    <span>
                      {t('home.readGuide', { category: post.category })}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </FeatureCardMotion>
            ))}
          </div>
        )}
      </section>

      {/* 5. Consultation CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 sm:pb-20">
        <FadeInUp
          distance={22}
          initialScale={0.988}
          duration={0.55}
          className="rounded-2xl bg-[#0B2559] dark:bg-[#0F1B33] border border-slate-800 p-5 sm:p-12 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 sm:gap-8"
        >
          <div className="max-w-2xl space-y-2 sm:space-y-3">
            <p className="text-xs font-semibold text-[#E0A82E]">
              {siteConfig.poweredBy}
            </p>
            <h2 className="text-xl sm:text-3xl font-semibold text-white leading-snug">
              {t('home.ctaHeading')}
            </h2>
            <p className="text-[13px] sm:text-base text-slate-300 leading-relaxed">
              {t('home.ctaDesc')}
            </p>
          </div>
          <div className="w-full lg:w-auto grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openBookingModal()}
              className="h-12 sm:h-auto px-6 py-3 rounded-xl sm:rounded-lg bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] font-semibold text-sm transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              {t('nav.bookConsultation')}
            </button>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                navigate('/contact');
              }}
              className="h-11 sm:h-auto inline-flex items-center justify-center px-5 py-3 rounded-xl sm:rounded-lg border border-white/30 hover:bg-white/10 text-white font-medium text-sm transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              {t('home.contactOffice')}
            </a>
          </div>
        </FadeInUp>
      </section>
    </div>
  );
}
