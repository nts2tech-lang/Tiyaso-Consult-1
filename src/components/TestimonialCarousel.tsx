import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
} from 'framer-motion';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Quote,
} from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';
import { VERTICALS, VERTICAL_LIST } from '../data/catalog';
import type { Testimonial, VerticalSlug } from '../types/advisory';
import { focusChildBySelector, resolveRovingIndex } from '../utils/a11y';
import {
  computeAutoPlayProgress,
  filterTestimonialsByVertical,
  formatSlideCounter,
  getInitials,
  getSwipeDirection,
  getVisibleSlideWindow,
  interleaveTestimonialsByVertical,
  wrapIndex,
} from '../utils/carousel';
import { isValidTestimonialLogoUrl } from '../utils/enquirySchemas';
import { TestimonialCarouselSkeleton } from './HomeSkeletons';
import { Image } from './Image';
import { FadeInUp, SectionHeaderReveal } from './MotionPrimitives';

export interface TestimonialCarouselProps {
  /** When set, locks the carousel to testimonials from a single service vertical. */
  vertical?: VerticalSlug;
  /** When true (e.g. on HomePage), renders interactive 4-vertical filter tabs. */
  showVerticalFilter?: boolean;
  /** When true in All Verticals view, round-robin interleaves all 4 service verticals. */
  interleaveVerticals?: boolean;
  /** Optional custom list of testimonials; defaults to live admin-managed testimonials from AdvisoryContext. */
  items?: Testimonial[];
  /** Auto-play slide duration in ms (defaults to 6000ms). */
  autoPlayMs?: number;
  /** Optional explicit loading override; falls back to AdvisoryContext testimonialsLoading. */
  loading?: boolean;
}

export type ClientTestimonialProps = TestimonialCarouselProps;

const SLIDE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const MAX_FRAME_DELTA_MS = 100;

export function TestimonialCarousel({
  vertical,
  showVerticalFilter = false,
  interleaveVerticals = true,
  items,
  autoPlayMs = 6000,
  loading,
}: TestimonialCarouselProps) {
  const {
    openBookingModal,
    testimonials: contextTestimonials,
    testimonialsLoading,
    siteConfig,
  } = useAdvisory();
  const prefersReducedMotion = useReducedMotion();

  const sourceItems = useMemo(() => {
    const base = items ?? contextTestimonials;
    return base
      .filter((t) => t.active !== false)
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  }, [items, contextTestimonials]);

  const [selectedFilter, setSelectedFilter] = useState<VerticalSlug | 'all'>(
    vertical ?? 'all'
  );
  const [[page, direction], setPageState] = useState<[number, number]>([0, 0]);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [isPausedByInteraction, setIsPausedByInteraction] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isDocumentHidden, setIsDocumentHidden] = useState(false);
  const [brokenLogos, setBrokenLogos] = useState<Record<string, boolean>>({});

  const elapsedMsRef = useRef<number>(0);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const activeCardProgressRef = useRef<HTMLSpanElement | null>(null);
  const filterTablistRef = useRef<HTMLDivElement | null>(null);

  // Sync filter when navigating between vertical landing pages
  useEffect(() => {
    setSelectedFilter(vertical ?? 'all');
    setPageState([0, 0]);
    elapsedMsRef.current = 0;
  }, [vertical]);

  // Pause auto-play cleanly when browser tab is backgrounded
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => {
      setIsDocumentHidden(document.visibilityState === 'hidden');
    };
    handleVisibility();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  const activeFilter: VerticalSlug | 'all' = vertical ?? selectedFilter;

  const filteredItems = useMemo(() => {
    const filtered = filterTestimonialsByVertical(sourceItems, activeFilter);
    if (activeFilter === 'all' && interleaveVerticals) {
      return interleaveTestimonialsByVertical(filtered);
    }
    return filtered;
  }, [sourceItems, activeFilter, interleaveVerticals]);

  const total = filteredItems.length;
  const activeIndex = wrapIndex(page, total);
  const current = filteredItems[activeIndex];

  const visibleDeck = useMemo(
    () => getVisibleSlideWindow(filteredItems, activeIndex, 4),
    [filteredItems, activeIndex]
  );

  const syncProgressDom = useCallback((progress: number) => {
    const clamped = Math.max(0, Math.min(1, progress));
    const transform = `scaleX(${clamped})`;
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = transform;
    }
    if (activeCardProgressRef.current) {
      activeCardProgressRef.current.style.transform = transform;
    }
  }, []);

  const resetAutoPlayProgress = useCallback(() => {
    elapsedMsRef.current = 0;
    syncProgressDom(0);
  }, [syncProgressDom]);

  const paginate = useCallback(
    (delta: number) => {
      if (total <= 1) return;
      resetAutoPlayProgress();
      setPageState(([prevPage]) => [prevPage + delta, delta >= 0 ? 1 : -1]);
    },
    [total, resetAutoPlayProgress]
  );

  const goToSlide = useCallback(
    (targetIndex: number) => {
      if (total <= 1 || targetIndex === activeIndex) return;
      resetAutoPlayProgress();
      const dir = targetIndex > activeIndex ? 1 : -1;
      setPageState([targetIndex, dir]);
    },
    [activeIndex, total, resetAutoPlayProgress]
  );

  const handleFilterChange = (nextFilter: VerticalSlug | 'all') => {
    resetAutoPlayProgress();
    setSelectedFilter(nextFilter);
    setPageState([0, 0]);
  };

  const canAutoAdvance =
    isAutoPlaying &&
    !isPausedByInteraction &&
    !isDragging &&
    !isDocumentHidden &&
    !prefersReducedMotion &&
    total > 1 &&
    autoPlayMs > 0;

  // Reset bar whenever the active slide or filter changes
  useEffect(() => {
    resetAutoPlayProgress();
  }, [activeIndex, activeFilter, resetAutoPlayProgress]);

  // Smooth rAF-driven auto-play timer & GPU scaleX progress bar (zero per-frame React re-renders)
  useEffect(() => {
    if (!canAutoAdvance) {
      syncProgressDom(
        !isAutoPlaying || prefersReducedMotion
          ? 0
          : computeAutoPlayProgress(elapsedMsRef.current, autoPlayMs)
      );
      return;
    }

    let rafId = 0;
    let lastTimestamp = performance.now();

    const step = (now: number) => {
      const delta = Math.min(MAX_FRAME_DELTA_MS, Math.max(0, now - lastTimestamp));
      lastTimestamp = now;
      elapsedMsRef.current += delta;

      const progress = computeAutoPlayProgress(elapsedMsRef.current, autoPlayMs);
      syncProgressDom(progress);

      if (elapsedMsRef.current >= autoPlayMs) {
        elapsedMsRef.current = 0;
        syncProgressDom(0);
        setPageState(([prevPage]) => [prevPage + 1, 1]);
        return;
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    canAutoAdvance,
    isAutoPlaying,
    prefersReducedMotion,
    autoPlayMs,
    activeIndex,
    activeFilter,
    syncProgressDom,
  ]);

  const handleDragStart = () => {
    setIsDragging(true);
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    setIsDragging(false);
    const swipeDir = getSwipeDirection(info.offset.x, info.velocity.x);
    if (swipeDir !== 0) {
      paginate(swipeDir);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      paginate(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      paginate(-1);
    } else if (e.key === 'Home' && total > 1) {
      e.preventDefault();
      goToSlide(0);
    } else if (e.key === 'End' && total > 1) {
      e.preventDefault();
      goToSlide(total - 1);
    }
  };

  const isLoading = loading ?? (!items && testimonialsLoading);

  if (isLoading && sourceItems.length === 0) {
    return (
      <TestimonialCarouselSkeleton
        showVerticalFilter={showVerticalFilter && !vertical}
      />
    );
  }

  if (sourceItems.length === 0) {
    return null;
  }

  const headingVertical = vertical ? VERTICALS[vertical] : null;
  const verticalMeta = current ? VERTICALS[current.vertical] : null;
  const eyebrowText = headingVertical
    ? `${headingVertical.shortTitle} · ${siteConfig.testimonialsEyebrow || 'Verified Client Outcomes'}`
    : siteConfig.testimonialsEyebrow || 'Verified Client Outcomes';
  const headingText = headingVertical
    ? `Proven Results Across ${headingVertical.shortTitle} Mandates`
    : siteConfig.testimonialsHeading ||
      'Trusted by Founders, Educators, Trustees & Campaign Teams';

  const hasValidLogo =
    Boolean(current?.logoUrl?.trim()) &&
    isValidTestimonialLogoUrl(current?.logoUrl ?? '') &&
    !brokenLogos[`${current?.id}:${current?.logoUrl}`];

  const slideVariants = {
    enter: (dir: number) =>
      prefersReducedMotion
        ? { opacity: 0, x: 0 }
        : {
            x: dir >= 0 ? 72 : -72,
            opacity: 0,
          },
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (dir: number) =>
      prefersReducedMotion
        ? { opacity: 0, x: 0 }
        : {
            x: dir >= 0 ? -72 : 72,
            opacity: 0,
          },
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label={
        headingVertical
          ? `${headingVertical.shortTitle} Client Testimonials`
          : 'Client Testimonials Across Four Advisory Verticals'
      }
      data-testid="testimonial-carousel"
      onMouseEnter={() => setIsPausedByInteraction(true)}
      onMouseLeave={() => setIsPausedByInteraction(false)}
      onFocusCapture={() => setIsPausedByInteraction(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsPausedByInteraction(false);
        }
      }}
      onKeyDown={handleKeyDown}
      className="bg-white dark:bg-[#0B1528] border-y border-slate-200 dark:border-slate-800 py-10 sm:py-16 lg:py-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {/* Section Header + Controls */}
        <SectionHeaderReveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6">
          <div className="max-w-2xl space-y-1.5 sm:space-y-2">
            <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
              {eyebrowText}
            </p>
            <h2
              className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-[#0B2559] dark:text-white tracking-tight leading-snug"
              style={{ textWrap: 'balance' }}
            >
              {headingText}
            </h2>
          </div>

          <div className="flex items-center justify-between lg:justify-end gap-3">
            <span
              data-testid="testimonial-counter"
              className="text-xs sm:text-sm font-mono font-medium text-slate-600 dark:text-slate-300 tabular-nums"
              aria-live={canAutoAdvance ? 'off' : 'polite'}
            >
              {formatSlideCounter(activeIndex, total)}
            </span>

            <div className="flex items-center gap-2">
              {total > 1 && !prefersReducedMotion && (
                <button
                  type="button"
                  onClick={() => setIsAutoPlaying((prev) => !prev)}
                  aria-pressed={!isAutoPlaying}
                  aria-label={
                    isAutoPlaying
                      ? 'Pause automatic slide rotation'
                      : 'Resume automatic slide rotation'
                  }
                  title={isAutoPlaying ? 'Pause auto-play' : 'Resume auto-play'}
                  className="w-11 h-11 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-xl sm:rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F1B33] text-slate-700 dark:text-slate-200 hover:border-[#0B2559] dark:hover:border-[#E0A82E] active:scale-95 transition-all"
                >
                  {isAutoPlaying ? (
                    <Pause className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Play className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => paginate(-1)}
                disabled={total <= 1}
                aria-label="Previous testimonial"
                className="w-11 h-11 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-xl sm:rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0F1B33] text-[#0B2559] dark:text-white hover:border-[#0B2559] dark:hover:border-[#E0A82E] disabled:opacity-40 active:scale-95 transition-all"
              >
                <ChevronLeft className="w-5 h-5 sm:w-4 sm:h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => paginate(1)}
                disabled={total <= 1}
                aria-label="Next testimonial"
                className="w-11 h-11 sm:w-10 sm:h-10 inline-flex items-center justify-center rounded-xl sm:rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] hover:bg-[#123375] dark:hover:bg-[#E0A82E] disabled:opacity-40 active:scale-95 transition-all"
              >
                <ChevronRight className="w-5 h-5 sm:w-4 sm:h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </SectionHeaderReveal>

        {/* Interactive 4-Vertical Filter Tabs (Landing Page Mode) */}
        {showVerticalFilter && !vertical && (() => {
          const filterOptions: Array<VerticalSlug | 'all'> = [
            'all',
            ...VERTICAL_LIST.map((v) => v.slug),
          ];
          const handleFilterTabKeyDown = (
            e: React.KeyboardEvent<HTMLButtonElement>,
            idx: number
          ) => {
            const result = resolveRovingIndex({
              key: e.key,
              currentIndex: idx,
              count: filterOptions.length,
              orientation: 'horizontal',
            });
            if (!result.handled) return;
            e.preventDefault();
            e.stopPropagation();
            const nextVal = filterOptions[result.nextIndex];
            if (nextVal) {
              handleFilterChange(nextVal);
              focusChildBySelector(
                filterTablistRef.current,
                '[role="tab"]',
                result.nextIndex
              );
            }
          };

          return (
            <div
              ref={filterTablistRef}
              role="tablist"
              aria-label="Filter client testimonials by service vertical"
              className="flex overflow-x-auto no-scrollbar flex-nowrap sm:flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-[#0F1B33] rounded-xl sm:rounded-lg border border-slate-200/80 dark:border-slate-800"
            >
              <button
                id="testimonial-filter-tab-all"
                type="button"
                role="tab"
                aria-selected={selectedFilter === 'all'}
                aria-controls="testimonial-carousel-stage"
                tabIndex={selectedFilter === 'all' ? 0 : -1}
                onClick={() => handleFilterChange('all')}
                onKeyDown={(e) => handleFilterTabKeyDown(e, 0)}
                className={`min-h-[40px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedFilter === 'all'
                    ? 'bg-white dark:bg-[#162747] text-[#0B2559] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All Verticals ({sourceItems.length})
              </button>
              {VERTICAL_LIST.map((v, vIdx) => {
                const count = sourceItems.filter((t) => t.vertical === v.slug).length;
                const isSelected = selectedFilter === v.slug;
                return (
                  <button
                    key={v.slug}
                    id={`testimonial-filter-tab-${v.slug}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls="testimonial-carousel-stage"
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => handleFilterChange(v.slug)}
                    onKeyDown={(e) => handleFilterTabKeyDown(e, vIdx + 1)}
                    className={`min-h-[40px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-white dark:bg-[#162747] text-[#0B2559] dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {v.shortTitle} ({count})
                  </button>
                );
              })}
            </div>
          );
        })()}

        {/* Swipeable Featured Testimonial Stage */}
        {current && verticalMeta ? (
          <FadeInUp distance={18} initialScale={0.99} delay={0.06}>
          <div
            id="testimonial-carousel-stage"
            role={showVerticalFilter && !vertical ? 'tabpanel' : undefined}
            aria-labelledby={
              showVerticalFilter && !vertical
                ? `testimonial-filter-tab-${selectedFilter}`
                : undefined
            }
            className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F1B33]"
            style={{ touchAction: 'pan-y' }}
          >
            {/* Compositor-only Auto-Play Progress Track */}
            {total > 1 && !prefersReducedMotion && (
              <div
                aria-hidden="true"
                className="relative z-10 h-[3px] w-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden"
              >
                <div
                  ref={progressBarRef}
                  data-testid="testimonial-autoplay-progress"
                  className="h-full w-full origin-left bg-gradient-to-r from-[#C8921F] via-[#E0A82E] to-[#F0C466] will-change-transform"
                  style={{ transform: 'scaleX(0)' }}
                />
              </div>
            )}

            <AnimatePresence initial={false} custom={direction} mode="popLayout">
              <motion.figure
                key={`${activeFilter}-${current.id}`}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  x: { duration: 0.36, ease: SLIDE_EASE },
                  opacity: { duration: 0.24, ease: 'easeOut' },
                }}
                drag={total > 1 ? 'x' : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.2}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                role="group"
                aria-roledescription="slide"
                aria-label={`Slide ${activeIndex + 1} of ${total}: ${current.name}, ${verticalMeta.shortTitle}`}
                data-testid="testimonial-active-slide"
                className="w-full grid grid-cols-1 lg:grid-cols-12 bg-slate-50 dark:bg-[#0F1B33] cursor-grab active:cursor-grabbing select-none"
              >
                {/* Left Quantitative Proof Column */}
                <div className="lg:col-span-4 bg-[#061229] dark:bg-[#081021] text-white p-5 sm:p-8 lg:p-9 flex flex-col justify-between gap-4 sm:gap-6 border-b lg:border-b-0 lg:border-r border-slate-800">
                  <div className="space-y-2.5 sm:space-y-4">
                    <div className="text-[11px] sm:text-xs font-medium text-[#F0C466] tracking-wide">
                      <span>
                        {verticalMeta.indexLabel}. {verticalMeta.shortTitle}
                      </span>
                      {current.timeframe && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="tabular-nums">{current.timeframe}</span>
                        </>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="text-2xl sm:text-4xl font-semibold tracking-tight text-white font-mono tabular-nums">
                        {current.metricValue ||
                          current.outcome.split(' ').slice(0, 2).join(' ')}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-300 leading-snug sm:leading-relaxed">
                        {current.metricLabel || current.outcome}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3.5 sm:pt-4 border-t border-white/10 flex flex-col gap-2.5 sm:gap-3">
                    <div className="space-y-0.5">
                      <div className="text-[11px] text-slate-400">
                        Engagement Scope
                      </div>
                      <div className="text-xs sm:text-[13px] font-medium text-slate-100 leading-snug">
                        {current.engagementScope || verticalMeta.tagline}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        openBookingModal({
                          vertical: current.vertical,
                          serviceTitle: current.engagementScope || undefined,
                        })
                      }
                      className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-[#F0C466] hover:text-white transition-colors py-1 whitespace-nowrap"
                    >
                      <span>Discuss a Similar Mandate</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Right Editorial Quote & Client Attribution Column */}
                <div className="lg:col-span-8 p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-5 sm:gap-8">
                  <div className="space-y-3 sm:space-y-5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="inline-flex items-center gap-2 text-xs sm:text-[13px] font-semibold text-[#A37010] dark:text-[#E0A82E] tabular-nums leading-snug">
                        <Quote
                          className="w-4 h-4 shrink-0 opacity-80"
                          aria-hidden="true"
                        />
                        <span>{current.outcome}</span>
                      </div>
                      {total > 1 && (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0">
                          <span className="sm:hidden">Swipe</span>
                          <span className="hidden sm:inline">
                            {isAutoPlaying && isPausedByInteraction
                              ? 'Paused while reading'
                              : 'Swipe or use arrows'}
                          </span>
                        </span>
                      )}
                    </div>

                    <blockquote className="text-[15px] sm:text-xl lg:text-[22px] font-normal text-slate-800 dark:text-slate-100 leading-relaxed sm:leading-[1.6] tracking-[-0.01em]">
                      &ldquo;{current.quote}&rdquo;
                    </blockquote>
                  </div>

                  <figcaption className="pt-4 sm:pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {hasValidLogo && current.logoUrl ? (
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white border border-slate-200 dark:border-slate-700 p-1.5 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                          <Image
                            src={current.logoUrl}
                            alt={`${current.organization} logo`}
                            width={56}
                            height={56}
                            onError={() =>
                              setBrokenLogos((prev) => ({
                                ...prev,
                                [`${current.id}:${current.logoUrl}`]: true,
                              }))
                            }
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                      ) : (
                        <div
                          aria-hidden="true"
                          className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#0B2559] dark:bg-[#162747] text-[#F0C466] flex items-center justify-center text-xs sm:text-sm font-semibold font-mono shrink-0"
                        >
                          {getInitials(current.name)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-sm sm:text-base font-semibold text-[#0B2559] dark:text-white truncate">
                          {current.name}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                          <span>{current.role}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="font-medium text-slate-700 dark:text-slate-300">
                            {current.organization}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{current.city}</span>
                        </div>
                      </div>
                    </div>
                  </figcaption>
                </div>
              </motion.figure>
            </AnimatePresence>
          </div>
          </FadeInUp>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No client stories are currently published for this vertical.
          </div>
        )}

        {/* Responsive Multi-Vertical Slide Deck (md+) & Pagination Controls */}
        {total > 1 && (
          <div className="space-y-4">
            {/* Synchronized 4-Column Quick-Jump Deck on Tablet & Desktop */}
            <div
              className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-3"
              role="group"
              aria-label="Client stories across advisory verticals"
            >
              {visibleDeck.map(({ item, index }) => {
                const isActive = index === activeIndex;
                const itemVertical = VERTICALS[item.vertical];
                const itemHasLogo =
                  Boolean(item.logoUrl?.trim()) &&
                  isValidTestimonialLogoUrl(item.logoUrl ?? '') &&
                  !brokenLogos[`${item.id}:${item.logoUrl}`];

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToSlide(index)}
                    aria-current={isActive ? 'true' : undefined}
                    aria-label={`View testimonial ${index + 1} of ${total}: ${item.name}, ${itemVertical.shortTitle}`}
                    className={`relative overflow-hidden p-3.5 rounded-xl text-left transition-colors border flex flex-col justify-between gap-2.5 ${
                      isActive
                        ? 'bg-[#0B2559] dark:bg-[#132342] text-white border-[#0B2559] dark:border-[#C8921F]/70'
                        : 'bg-slate-50 dark:bg-[#0F1B33] text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                      <span
                        className={
                          isActive
                            ? 'text-[#F0C466]'
                            : 'text-[#A37010] dark:text-[#E0A82E]'
                        }
                      >
                        {itemVertical.indexLabel}. {itemVertical.shortTitle}
                      </span>
                      <span
                        className={`font-mono tabular-nums shrink-0 ${
                          isActive
                            ? 'text-white/90'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {item.metricValue || item.timeframe || ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 min-w-0">
                      {itemHasLogo && item.logoUrl ? (
                        <span className="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center shrink-0 overflow-hidden">
                          <Image
                            src={item.logoUrl}
                            alt=""
                            aria-hidden="true"
                            width={32}
                            height={32}
                            onError={() =>
                              setBrokenLogos((prev) => ({
                                ...prev,
                                [`${item.id}:${item.logoUrl}`]: true,
                              }))
                            }
                            className="max-w-full max-h-full object-contain"
                          />
                        </span>
                      ) : (
                        <span
                          aria-hidden="true"
                          className={`w-8 h-8 rounded-lg flex items-center justify-center text-[11px] font-semibold font-mono shrink-0 ${
                            isActive
                              ? 'bg-white/10 text-[#F0C466]'
                              : 'bg-[#0B2559]/10 dark:bg-white/10 text-[#0B2559] dark:text-[#F0C466]'
                          }`}
                        >
                          {getInitials(item.name)}
                        </span>
                      )}
                      <span className="min-w-0">
                        <span className="text-xs font-semibold block truncate leading-tight">
                          {item.name}
                        </span>
                        <span
                          className={`text-[11px] block truncate mt-0.5 ${
                            isActive
                              ? 'text-slate-300'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {item.organization} · {item.city}
                        </span>
                      </span>
                    </div>

                    {isActive && !prefersReducedMotion && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/15 overflow-hidden"
                      >
                        <span
                          ref={activeCardProgressRef}
                          className="block h-full w-full origin-left bg-[#F0C466] will-change-transform"
                          style={{ transform: 'scaleX(0)' }}
                        />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Compact Pagination Indicators (Mobile + Full Deck Jump on Desktop) */}
            <div
              className="flex items-center justify-center gap-1"
              role="group"
              aria-label="Testimonial slide indicators"
            >
              {filteredItems.map((item, idx) => {
                const isActive = idx === activeIndex;
                const itemVertical = VERTICALS[item.vertical];
                return (
                  <button
                    key={`dot-${item.id}`}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    aria-label={`Go to testimonial ${idx + 1} of ${total}: ${item.name} (${itemVertical.shortTitle})`}
                    aria-current={isActive ? 'true' : undefined}
                    className="min-w-[28px] min-h-[32px] inline-flex items-center justify-center focus-visible:outline-2 focus-visible:outline-[#C8921F] rounded-full"
                  >
                    <span
                      className={`block h-2 rounded-full transition-all duration-200 ${
                        isActive
                          ? 'w-7 bg-[#0B2559] dark:bg-[#E0A82E]'
                          : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400 dark:hover:bg-slate-500'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export const ClientTestimonial = TestimonialCarousel;
