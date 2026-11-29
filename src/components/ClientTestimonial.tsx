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
import {
  filterTestimonialsByVertical,
  formatSlideCounter,
  getInitials,
  getSwipeDirection,
  wrapIndex,
} from '../utils/carousel';
import { isValidTestimonialLogoUrl } from '../utils/enquirySchemas';

export interface ClientTestimonialProps {
  /** When set, locks the carousel to testimonials from a single service vertical. */
  vertical?: VerticalSlug;
  /** When true (e.g. on HomePage), renders interactive vertical filter tabs. */
  showVerticalFilter?: boolean;
  /** Optional custom list of testimonials; defaults to live admin-managed testimonials from AdvisoryContext. */
  items?: Testimonial[];
  /** Autoplay interval in ms (defaults to 6500ms). */
  autoPlayMs?: number;
}

const SLIDE_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function ClientTestimonial({
  vertical,
  showVerticalFilter = false,
  items,
  autoPlayMs = 6500,
}: ClientTestimonialProps) {
  const { openBookingModal, testimonials: contextTestimonials, siteConfig } =
    useAdvisory();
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
  const [brokenLogos, setBrokenLogos] = useState<Record<string, boolean>>({});
  const dragStartRef = useRef<number>(0);

  // Sync filter when navigating between vertical landing pages
  useEffect(() => {
    setSelectedFilter(vertical ?? 'all');
    setPageState([0, 0]);
  }, [vertical]);

  const activeFilter: VerticalSlug | 'all' = vertical ?? selectedFilter;

  const filteredItems = useMemo(
    () => filterTestimonialsByVertical(sourceItems, activeFilter),
    [sourceItems, activeFilter]
  );

  const total = filteredItems.length;
  const activeIndex = wrapIndex(page, total);
  const current = filteredItems[activeIndex];

  const paginate = useCallback(
    (delta: number) => {
      if (total <= 1) return;
      setPageState(([prevPage]) => [prevPage + delta, delta >= 0 ? 1 : -1]);
    },
    [total]
  );

  const goToSlide = useCallback(
    (targetIndex: number) => {
      if (total <= 1 || targetIndex === activeIndex) return;
      const dir = targetIndex > activeIndex ? 1 : -1;
      setPageState([targetIndex, dir]);
    },
    [activeIndex, total]
  );

  const handleFilterChange = (nextFilter: VerticalSlug | 'all') => {
    setSelectedFilter(nextFilter);
    setPageState([0, 0]);
  };

  // Auto-advance timer (pauses on hover, focus, drag, or reduced motion)
  useEffect(() => {
    if (
      !isAutoPlaying ||
      isPausedByInteraction ||
      isDragging ||
      prefersReducedMotion ||
      total <= 1
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setPageState(([prevPage]) => [prevPage + 1, 1]);
    }, autoPlayMs);
    return () => window.clearInterval(timer);
  }, [
    isAutoPlaying,
    isPausedByInteraction,
    isDragging,
    prefersReducedMotion,
    total,
    autoPlayMs,
  ]);

  const handleDragStart = () => {
    setIsDragging(true);
    dragStartRef.current = Date.now();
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
    }
  };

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
            x: dir >= 0 ? 96 : -96,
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
            x: dir >= 0 ? -96 : 96,
            opacity: 0,
          },
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label={
        headingVertical
          ? `${headingVertical.shortTitle} Client Testimonials`
          : 'Client Testimonials Across Advisory Verticals'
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
        {/* Section Header + Top Navigation Controls */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, ease: SLIDE_EASE }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6"
        >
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
              aria-live="polite"
            >
              {formatSlideCounter(activeIndex, total)}
            </span>

            <div className="flex items-center gap-2">
              {total > 1 && !prefersReducedMotion && (
                <button
                  type="button"
                  onClick={() => setIsAutoPlaying((prev) => !prev)}
                  aria-label={
                    isAutoPlaying
                      ? 'Pause testimonial auto-rotation'
                      : 'Resume testimonial auto-rotation'
                  }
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
        </motion.div>

        {/* Interactive Vertical Filter Tabs (Home Page Mode) */}
        {showVerticalFilter && !vertical && (
          <div
            role="tablist"
            aria-label="Filter client testimonials by service vertical"
            className="flex overflow-x-auto no-scrollbar flex-nowrap sm:flex-wrap gap-1.5 p-1 bg-slate-100 dark:bg-[#0F1B33] rounded-xl sm:rounded-lg border border-slate-200/80 dark:border-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedFilter === 'all'}
              onClick={() => handleFilterChange('all')}
              className={`min-h-[38px] sm:min-h-0 px-3.5 py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedFilter === 'all'
                  ? 'bg-white dark:bg-[#162747] text-[#0B2559] dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              All Verticals ({sourceItems.length})
            </button>
            {VERTICAL_LIST.map((v) => {
              const count = sourceItems.filter((t) => t.vertical === v.slug).length;
              return (
                <button
                  key={v.slug}
                  type="button"
                  role="tab"
                  aria-selected={selectedFilter === v.slug}
                  onClick={() => handleFilterChange(v.slug)}
                  className={`min-h-[38px] sm:min-h-0 px-3.5 py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    selectedFilter === v.slug
                      ? 'bg-white dark:bg-[#162747] text-[#0B2559] dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {v.shortTitle} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Swipeable Framer Motion Stage */}
        {current && verticalMeta ? (
          <div
            className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0F1B33]"
            style={{ touchAction: 'pan-y' }}
          >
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
                dragElastic={0.22}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                data-testid="testimonial-active-slide"
                className="w-full grid grid-cols-1 lg:grid-cols-12 bg-slate-50 dark:bg-[#0F1B33] cursor-grab active:cursor-grabbing select-none"
              >
                {/* Left Quantitative Proof Column */}
                <div className="lg:col-span-4 bg-[#061229] dark:bg-[#081021] text-white p-4 sm:p-8 lg:p-9 flex flex-col justify-between gap-3.5 sm:gap-6 border-b lg:border-b-0 lg:border-r border-slate-800">
                  <div className="space-y-2 sm:space-y-4">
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

                  <div className="pt-3 sm:pt-4 border-t border-white/10 flex flex-col gap-2 sm:gap-3">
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
                      className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-[#F0C466] hover:text-white transition-colors py-0.5 whitespace-nowrap"
                    >
                      <span>Discuss a Similar Mandate</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Right Editorial Quote & Client Attribution Column */}
                <div className="lg:col-span-8 p-4 sm:p-8 lg:p-10 flex flex-col justify-between gap-4 sm:gap-8">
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
                            Swipe or use arrows
                          </span>
                        </span>
                      )}
                    </div>

                    <blockquote className="text-[14.5px] sm:text-xl lg:text-[22px] font-normal text-slate-800 dark:text-slate-100 leading-relaxed sm:leading-[1.6] tracking-[-0.01em]">
                      &ldquo;{current.quote}&rdquo;
                    </blockquote>
                  </div>

                  <figcaption className="pt-3.5 sm:pt-5 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                      {hasValidLogo && current.logoUrl ? (
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white border border-slate-200 dark:border-slate-700 p-1.5 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                          <img
                            src={current.logoUrl}
                            alt={`${current.organization} logo`}
                            loading="lazy"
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
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No client stories are currently published for this vertical.
          </div>
        )}

        {/* Bottom Client Story Selector & Pagination Dots */}
        {total > 1 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            {/* Quick-jump client tabs on tablet/desktop */}
            <div className="hidden md:flex items-center gap-2 overflow-x-auto no-scrollbar">
              {filteredItems.map((item, idx) => {
                const isActive = idx === activeIndex;
                const itemHasLogo =
                  Boolean(item.logoUrl?.trim()) &&
                  isValidTestimonialLogoUrl(item.logoUrl ?? '') &&
                  !brokenLogos[`${item.id}:${item.logoUrl}`];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    aria-current={isActive ? 'true' : undefined}
                    aria-label={`View testimonial ${idx + 1} of ${total}: ${item.name}`}
                    className={`px-3 py-2 rounded-lg text-left transition-colors whitespace-nowrap shrink-0 border flex items-center gap-2.5 ${
                      isActive
                        ? 'bg-[#0B2559] dark:bg-[#162747] text-white border-[#0B2559] dark:border-[#C8921F]/60'
                        : 'bg-slate-50 dark:bg-[#0F1B33] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    {itemHasLogo && item.logoUrl && (
                      <span className="w-7 h-7 rounded-md bg-white p-0.5 flex items-center justify-center shrink-0 overflow-hidden">
                        <img
                          src={item.logoUrl}
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          onError={() =>
                            setBrokenLogos((prev) => ({
                              ...prev,
                              [`${item.id}:${item.logoUrl}`]: true,
                            }))
                          }
                          className="max-w-full max-h-full object-contain"
                        />
                      </span>
                    )}
                    <span>
                      <span className="text-xs font-semibold block leading-tight">
                        {item.name}
                      </span>
                      <span
                        className={`text-[11px] block mt-0.5 ${
                          isActive
                            ? 'text-[#F0C466]'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {item.metricValue || item.organization} · {item.city}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Compact Progress Dots (visible everywhere, centered on mobile) */}
            <div
              className="flex items-center justify-center sm:justify-end gap-1.5"
              role="group"
              aria-label="Testimonial pagination"
            >
              {filteredItems.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={`dot-${item.id}`}
                    type="button"
                    onClick={() => goToSlide(idx)}
                    aria-label={`Go to testimonial ${idx + 1} of ${total}: ${item.name}`}
                    aria-current={isActive ? 'true' : undefined}
                    className="min-w-[28px] min-h-[28px] inline-flex items-center justify-center focus-visible:outline-2 focus-visible:outline-[#C8921F] rounded-full"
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
