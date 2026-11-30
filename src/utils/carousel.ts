import type { Testimonial, VerticalSlug } from '../types/advisory';

export const DEFAULT_SWIPE_DISTANCE_PX = 48;
export const DEFAULT_SWIPE_CONFIDENCE_THRESHOLD = 8000;

export const CANONICAL_VERTICAL_ORDER: readonly VerticalSlug[] = [
  'business-growth',
  'play-school',
  'election-campaign',
  'ngo-growth',
];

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
 * Round-robin interleaves testimonials across the four service verticals so
 * landing-page auto-play cycles through all four verticals immediately
 * (Business Growth -> Play School -> Election Campaign -> NGO Growth -> ...).
 */
export function interleaveTestimonialsByVertical(
  testimonials: Testimonial[],
  verticalOrder: readonly VerticalSlug[] = CANONICAL_VERTICAL_ORDER
): Testimonial[] {
  if (testimonials.length <= 1) return [...testimonials];

  const buckets = new Map<VerticalSlug, Testimonial[]>();
  for (const slug of verticalOrder) {
    buckets.set(slug, []);
  }
  const extra: Testimonial[] = [];

  for (const item of testimonials) {
    const bucket = buckets.get(item.vertical);
    if (bucket) {
      bucket.push(item);
    } else {
      extra.push(item);
    }
  }

  const result: Testimonial[] = [];
  let maxDepth = 0;
  for (const list of buckets.values()) {
    if (list.length > maxDepth) maxDepth = list.length;
  }

  for (let round = 0; round < maxDepth; round++) {
    for (const slug of verticalOrder) {
      const list = buckets.get(slug);
      if (list && round < list.length) {
        result.push(list[round]);
      }
    }
  }

  return result.concat(extra);
}

/**
 * Returns a stable paged window of up to `windowSize` slides containing `activeIndex`.
 * When paired with 4-vertical interleaving and windowSize = 4, each page displays
 * one client quote from every service vertical side-by-side.
 */
export function getVisibleSlideWindow<T>(
  items: readonly T[],
  activeIndex: number,
  windowSize: number = 4
): Array<{ item: T; index: number }> {
  const total = items.length;
  if (total === 0 || windowSize <= 0) return [];

  const safeActive = wrapIndex(activeIndex, total);
  if (total <= windowSize) {
    return items.map((item, index) => ({ item, index }));
  }

  const pageStart = Math.floor(safeActive / windowSize) * windowSize;
  const clampedStart = Math.min(pageStart, total - windowSize);

  const windowItems: Array<{ item: T; index: number }> = [];
  for (let offset = 0; offset < windowSize; offset++) {
    const idx = clampedStart + offset;
    windowItems.push({ item: items[idx], index: idx });
  }
  return windowItems;
}

/**
 * Computes a clamped [0, 1] auto-play progress fraction for GPU scaleX bars.
 */
export function computeAutoPlayProgress(
  elapsedMs: number,
  durationMs: number
): number {
  if (!Number.isFinite(elapsedMs) || !Number.isFinite(durationMs) || durationMs <= 0) {
    return 0;
  }
  if (elapsedMs <= 0) return 0;
  if (elapsedMs >= durationMs) return 1;
  return elapsedMs / durationMs;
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
