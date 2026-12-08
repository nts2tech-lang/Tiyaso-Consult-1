export const PRELOADER_ELEMENT_ID = 'tiyaso-preloader';
export const PRELOADER_LOADING_CLASS = 'tiyaso-loading';
export const PRELOADER_EXIT_CLASS = 'tiyaso-preloader--exit';
export const PRELOADER_MIN_DWELL_MS = 420;
export const PRELOADER_EXIT_DURATION_MS = 340;

declare global {
  interface Window {
    __TIYASO_LOAD_START__?: number;
    __TIYASO_PRELOADER_FAILSAFE__?: number;
    __TIYASO_PRELOADER_DISMISSED__?: boolean;
  }
}

export interface PreloaderDwellOptions {
  startedAtMs?: number;
  nowMs?: number;
  minDwellMs?: number;
  prefersReducedMotion?: boolean;
}

/**
 * Computes how many milliseconds remain before the preloader should begin its exit
 * transition so the brand logo animation finishes gracefully on fast connections
 * without adding extra wait time on slower loads.
 */
export function computePreloaderRemainingDwellMs(
  options: PreloaderDwellOptions
): number {
  if (options.prefersReducedMotion) {
    return 0;
  }

  const minDwellMs = Math.max(0, options.minDwellMs ?? PRELOADER_MIN_DWELL_MS);
  const startedAtMs = options.startedAtMs;
  const nowMs = options.nowMs ?? Date.now();

  if (
    typeof startedAtMs !== 'number' ||
    !Number.isFinite(startedAtMs) ||
    !Number.isFinite(nowMs) ||
    startedAtMs > nowMs
  ) {
    return 0;
  }

  const elapsed = nowMs - startedAtMs;
  return Math.max(0, Math.min(minDwellMs, Math.round(minDwellMs - elapsed)));
}

/**
 * Returns the DOM removal delay after adding the exit transition class.
 */
export function computePreloaderRemovalDelayMs(
  prefersReducedMotion: boolean
): number {
  return prefersReducedMotion ? 0 : PRELOADER_EXIT_DURATION_MS + 40;
}

/**
 * Smoothly dismisses and removes the initial HTML preloader overlay once React
 * has rendered the first interactive frame. Idempotent and safe in SSR/test contexts.
 */
export function dismissInitialPreloader(options?: {
  minDwellMs?: number;
}): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  const root = document.documentElement;
  const overlay = document.getElementById(PRELOADER_ELEMENT_ID);

  if (window.__TIYASO_PRELOADER_FAILSAFE__) {
    window.clearTimeout(window.__TIYASO_PRELOADER_FAILSAFE__);
    window.__TIYASO_PRELOADER_FAILSAFE__ = undefined;
  }

  if (!overlay || window.__TIYASO_PRELOADER_DISMISSED__) {
    root.classList.remove(PRELOADER_LOADING_CLASS);
    overlay?.remove();
    window.__TIYASO_PRELOADER_DISMISSED__ = true;
    return () => {};
  }

  const prefersReducedMotion = Boolean(
    window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const dwellDelayMs = computePreloaderRemainingDwellMs({
    startedAtMs: window.__TIYASO_LOAD_START__,
    nowMs: Date.now(),
    minDwellMs: options?.minDwellMs ?? PRELOADER_MIN_DWELL_MS,
    prefersReducedMotion,
  });
  const removalDelayMs = computePreloaderRemovalDelayMs(prefersReducedMotion);

  let raf1 = 0;
  let raf2 = 0;
  let dwellTimer = 0;
  let removeTimer = 0;

  const beginExit = () => {
    if (window.__TIYASO_PRELOADER_DISMISSED__) return;
    window.__TIYASO_PRELOADER_DISMISSED__ = true;
    root.classList.remove(PRELOADER_LOADING_CLASS);

    const currentOverlay = document.getElementById(PRELOADER_ELEMENT_ID);
    if (!currentOverlay) return;

    if (prefersReducedMotion) {
      currentOverlay.remove();
      return;
    }

    currentOverlay.classList.add(PRELOADER_EXIT_CLASS);
    currentOverlay.setAttribute('aria-hidden', 'true');
    removeTimer = window.setTimeout(() => {
      currentOverlay.remove();
    }, removalDelayMs);
  };

  // Wait two animation frames so React's painted homepage sits cleanly behind the overlay
  raf1 = window.requestAnimationFrame(() => {
    raf2 = window.requestAnimationFrame(() => {
      if (dwellDelayMs <= 0) {
        beginExit();
      } else {
        dwellTimer = window.setTimeout(beginExit, dwellDelayMs);
      }
    });
  });

  return () => {
    if (raf1) window.cancelAnimationFrame(raf1);
    if (raf2) window.cancelAnimationFrame(raf2);
    if (dwellTimer) window.clearTimeout(dwellTimer);
    if (removeTimer) window.clearTimeout(removeTimer);
  };
}
