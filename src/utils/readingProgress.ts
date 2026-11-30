/**
 * Pure utilities for the subtle top reading progress bar on long-form
 * Blog and Service pages.
 */

export interface ScrollMetrics {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}

/**
 * Critically damped spring physics tuned for 60Hz–144Hz+ displays:
 * stays responsive during active scrolling and glides smoothly to rest
 * without overshoot when the user stops scrolling.
 */
export const READING_PROGRESS_SPRING = {
  stiffness: 260,
  damping: 32,
  mass: 0.45,
  restDelta: 0.0005,
  restSpeed: 0.001,
} as const;

/**
 * Determines whether the reading progress bar should be active for the current route.
 * Enabled on Blog index/article pages (`/blog`, `/blog/:slug`) and Service hub/vertical
 * pages (`/services`, `/services/:slug`), and hidden on 404 or non-editorial routes.
 */
export function isReadingProgressRoute(
  route: string,
  activeBlogSlug?: string | null,
  isNotFound = false
): boolean {
  if (isNotFound) return false;
  if (activeBlogSlug && activeBlogSlug.trim().length > 0) return true;

  const normalized = (route || '').trim().toLowerCase();
  return (
    normalized === '/blog' ||
    normalized.startsWith('/blog/') ||
    normalized === '/services' ||
    normalized.startsWith('/services/')
  );
}

/**
 * Computes a clamped scroll progress ratio in [0, 1] from document scroll metrics.
 * Safely handles zero/negative scrollable heights and mobile rubber-band overscroll.
 */
export function computeScrollProgress({
  scrollTop,
  scrollHeight,
  clientHeight,
}: ScrollMetrics): number {
  if (
    !Number.isFinite(scrollTop) ||
    !Number.isFinite(scrollHeight) ||
    !Number.isFinite(clientHeight)
  ) {
    return 0;
  }

  const maxScrollable = scrollHeight - clientHeight;
  if (maxScrollable <= 0) return 0;

  const ratio = scrollTop / maxScrollable;
  if (ratio <= 0) return 0;
  if (ratio >= 1) return 1;
  return ratio;
}

/**
 * Converts a [0, 1] scroll ratio into an integer percentage [0, 100] for ARIA semantics.
 */
export function formatReadingProgressPercent(ratio: number): number {
  if (!Number.isFinite(ratio)) return 0;
  return Math.min(100, Math.max(0, Math.round(ratio * 100)));
}
