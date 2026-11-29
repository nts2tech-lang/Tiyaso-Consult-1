import type { Testimonial, VerticalSlug } from '../types/advisory';

export const DEFAULT_SWIPE_DISTANCE_PX = 48;
export const DEFAULT_SWIPE_CONFIDENCE_THRESHOLD = 8000;

/**
 * Wraps any slide index safely into [0, length - 1].
 * Returns 0 when length <= 0.
 */
export function wrapIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

/**
 * Computes swipe momentum (|offset| * velocity), matching Framer Motion's
 * standard drag confidence heuristic.
 */
export function computeSwipePower(offsetX: number, velocityX: number): number {
  return Math.abs(offsetX) * velocityX;
}

/**
 * Resolves whether a horizontal drag/swipe gesture should navigate to:
 *  - `1`  (next slide, user swiped left)
 *  - `-1` (previous slide, user swiped right)
 *  - `0`  (snap back, threshold not reached)
 */
export function getSwipeDirection(
  offsetX: number,
  velocityX: number,
  distanceThreshold: number = DEFAULT_SWIPE_DISTANCE_PX,
  confidenceThreshold: number = DEFAULT_SWIPE_CONFIDENCE_THRESHOLD
): -1 | 0 | 1 {
  const power = computeSwipePower(offsetX, velocityX);
  if (power < -confidenceThreshold || offsetX <= -distanceThreshold) {
    return 1;
  }
  if (power > confidenceThreshold || offsetX >= distanceThreshold) {
    return -1;
  }
  return 0;
}

/**
 * Filters testimonials by a specific service vertical or returns all.
 */
export function filterTestimonialsByVertical(
  testimonials: Testimonial[],
  vertical: VerticalSlug | 'all'
): Testimonial[] {
  if (vertical === 'all') return testimonials;
  return testimonials.filter((item) => item.vertical === vertical);
}

/**
 * Formats zero-padded tabular slide counter text (e.g. "01 / 03").
 */
export function formatSlideCounter(activeIndex: number, total: number): string {
  if (total <= 0) return '00 / 00';
  const safeIdx = wrapIndex(activeIndex, total);
  const pad = total >= 10 ? 2 : 2;
  return `${String(safeIdx + 1).padStart(pad, '0')} / ${String(total).padStart(pad, '0')}`;
}

/**
 * Extracts 1-2 uppercase initials from a client's full name (ignoring common prefixes like Dr.).
 */
export function getInitials(name: string): string {
  const cleaned = name
    .replace(/^(dr|mr|mrs|ms|prof)\.?\s+/i, '')
    .replace(/&/g, ' ')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
