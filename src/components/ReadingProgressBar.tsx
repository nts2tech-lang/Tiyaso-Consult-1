import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';
import { useAdvisory } from '../context/AdvisoryContext';
import {
  READING_PROGRESS_SPRING,
  computeScrollProgress,
  formatReadingProgressPercent,
  isReadingProgressRoute,
} from '../utils/readingProgress';

/**
 * Subtle top-of-viewport reading progress indicator for long-form Blog and Service pages.
 * Drives GPU-composited `scaleX` through Framer Motion's `useMotionValue` + `useSpring`
 * so active scrolling stays crisp with zero per-frame React re-renders and settles with
 * a smooth, critically damped spring deceleration on 60Hz–144Hz+ displays.
 */
export function ReadingProgressBar() {
  const { route, activeBlogSlug, isNotFound } = useAdvisory();
  const enabled = isReadingProgressRoute(route, activeBlogSlug, isNotFound);
  const prefersReducedMotion = useReducedMotion();

  const rawProgress = useMotionValue(0);
  const springProgress = useSpring(rawProgress, READING_PROGRESS_SPRING);
  const scaleX = prefersReducedMotion ? rawProgress : springProgress;

  const [isVisible, setIsVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastPercentRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled) {
      rawProgress.jump(0);
      springProgress.jump(0);
      lastPercentRef.current = 0;
      setIsVisible(false);
      return;
    }

    const syncMetrics = (immediate = false) => {
      rafRef.current = null;
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const next = computeScrollProgress({
        scrollTop,
        scrollHeight: doc.scrollHeight,
        clientHeight: window.innerHeight || doc.clientHeight,
      });

      if (immediate) {
        rawProgress.jump(next);
        springProgress.jump(next);
      } else {
        rawProgress.set(next);
      }

      const nextPercent = formatReadingProgressPercent(next);
      if (nextPercent !== lastPercentRef.current) {
        lastPercentRef.current = nextPercent;
        containerRef.current?.setAttribute('aria-valuenow', String(nextPercent));
      }

      const nextVisible = next > 0.004;
      setIsVisible((prev) => (prev === nextVisible ? prev : nextVisible));
    };

    const scheduleMeasure = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => syncMetrics(false));
    };

    // Snap immediately on route entry so navigating between articles never springs backward
    syncMetrics(true);

    window.addEventListener('scroll', scheduleMeasure, { passive: true });
    window.addEventListener('resize', scheduleMeasure, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(scheduleMeasure);
      resizeObserver.observe(document.documentElement);
    }

    return () => {
      window.removeEventListener('scroll', scheduleMeasure);
      window.removeEventListener('resize', scheduleMeasure);
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [enabled, route, activeBlogSlug, rawProgress, springProgress]);

  if (!enabled) return null;

  return (
    <div
      ref={containerRef}
      role="progressbar"
      aria-label="Reading progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      data-testid="reading-progress-bar"
      className={`fixed top-0 left-0 right-0 z-[45] h-[3px] pointer-events-none transition-opacity duration-200 bg-slate-200/50 dark:bg-slate-800/60 ${
        isVisible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <motion.div
        className="h-full w-full origin-left bg-gradient-to-r from-[#0B2559] via-[#C8921F] to-[#E0A82E] dark:from-[#C8921F] dark:via-[#E0A82E] dark:to-[#F4CE6A] will-change-transform"
        style={{ scaleX }}
      />
    </div>
  );
}

export default ReadingProgressBar;
