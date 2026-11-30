import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';

export const SCROLL_TO_TOP_THRESHOLD_PX = 500;

export function shouldShowScrollToTop(
  scrollY: number,
  thresholdPx = SCROLL_TO_TOP_THRESHOLD_PX
): boolean {
  return Number.isFinite(scrollY) && scrollY > thresholdPx;
}

/**
 * Subtle floating ScrollToTop button positioned in the bottom-right corner,
 * tucked cleanly above the FloatingWhatsAppButton once the user scrolls past 500px.
 */
export function ScrollToTop() {
  const { route } = useAdvisory();
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updateVisibility = () => {
      rafRef.current = null;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const next = shouldShowScrollToTop(y);
      setVisible((prev) => (prev === next ? prev : next));
    };

    const handleScroll = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(updateVisibility);
    };

    updateVisibility();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, [route]);

  const handleScrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  // Tucked cleanly above FloatingWhatsAppButton on public routes; sits near corner on /admin
  const positionClass =
    route === '/admin'
      ? 'right-4 bottom-6 lg:right-6 lg:bottom-6'
      : 'right-4 bottom-[calc(8.5rem+env(safe-area-inset-bottom))] lg:right-6 lg:bottom-[5.25rem]';

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          key="scroll-to-top-btn"
          type="button"
          data-testid="scroll-to-top-button"
          onClick={handleScrollToTop}
          aria-label="Scroll back to top"
          title="Back to top"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.92 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.92 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className={`fixed ${positionClass} z-40 w-10 h-10 inline-flex items-center justify-center rounded-xl bg-white/95 hover:bg-white dark:bg-[#0F1B33]/95 dark:hover:bg-[#162747] backdrop-blur-md text-[#0B2559] dark:text-[#E0A82E] border border-slate-200/90 dark:border-slate-700/90 hover:border-[#C8921F] dark:hover:border-[#E0A82E] shadow-[0_6px_20px_rgba(6,18,41,0.14)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.45)] hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8921F] focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-[#081021]`}
        >
          <ArrowUp className="w-4 h-4" strokeWidth={2.25} aria-hidden="true" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

export default ScrollToTop;
