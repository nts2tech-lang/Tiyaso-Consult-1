export interface TocHeadingItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface ExtractHeadingsOptions {
  /** CSS selector for headings to scan (default: 'h2, h3') */
  selector?: string;
  /** CSS selector for headings or ancestors that should be excluded from the TOC */
  excludeSelector?: string;
  /** Optional cap on total items returned */
  maxItems?: number;
}

export const DEFAULT_TOC_EXCLUDE_SELECTOR =
  '[data-toc-ignore="true"], [data-toc-ignore="true"] *, .sr-only, [aria-hidden="true"]';

/**
 * Converts arbitrary heading text into a clean, deterministic URL-safe slug.
 */
export function slugifyHeadingText(text: string): string {
  const normalized = text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/g, '');

  return normalized || 'section';
}

/**
 * Produces a collision-free heading ID, preserving valid existing IDs when unique
 * and appending deterministic numeric suffixes (-2, -3, ...) on duplicates.
 */
export function buildUniqueHeadingId(
  text: string,
  usedIds: Set<string>,
  existingId?: string | null
): string {
  const trimmedExisting = existingId?.trim();
  if (trimmedExisting && !usedIds.has(trimmedExisting)) {
    usedIds.add(trimmedExisting);
    return trimmedExisting;
  }

  const base = slugifyHeadingText(text);
  if (!usedIds.has(base)) {
    usedIds.add(base);
    return base;
  }

  let suffix = 2;
  while (usedIds.has(`${base}-${suffix}`)) {
    suffix += 1;
  }
  const uniqueId = `${base}-${suffix}`;
  usedIds.add(uniqueId);
  return uniqueId;
}

/**
 * Scans a DOM container for `h2` and `h3` headings, assigns deterministic unique IDs
 * when missing, and returns an ordered list of TOC entries.
 */
export function extractHeadingsFromContainer(
  container: ParentNode,
  options: ExtractHeadingsOptions = {}
): TocHeadingItem[] {
  const selector = options.selector ?? 'h2, h3';
  const excludeSelector = options.excludeSelector ?? DEFAULT_TOC_EXCLUDE_SELECTOR;
  const maxItems = options.maxItems;

  const nodes = Array.from(container.querySelectorAll<HTMLElement>(selector));
  const usedIds = new Set<string>();
  const items: TocHeadingItem[] = [];

  for (const el of nodes) {
    if (excludeSelector && el.matches(excludeSelector)) {
      continue;
    }

    const rawText = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (!rawText) {
      continue;
    }

    const tagName = el.tagName.toUpperCase();
    const level: 2 | 3 = tagName === 'H3' ? 3 : 2;
    const id = buildUniqueHeadingId(rawText, usedIds, el.id);

    if (el.id !== id) {
      el.id = id;
    }

    items.push({ id, text: rawText, level });

    if (typeof maxItems === 'number' && items.length >= maxItems) {
      break;
    }
  }

  return items;
}

/**
 * Computes which heading ID should be highlighted as active based on each heading's
 * viewport-relative `top` offset and the sticky header clearance threshold.
 */
export function computeActiveHeadingId(
  positions: Array<{ id: string; top: number }>,
  offsetPx = 128,
  isAtBottom = false
): string | null {
  if (positions.length === 0) {
    return null;
  }

  if (isAtBottom) {
    return positions[positions.length - 1].id;
  }

  let activeId = positions[0].id;
  for (const entry of positions) {
    if (entry.top <= offsetPx) {
      activeId = entry.id;
    } else {
      break;
    }
  }

  return activeId;
}

/**
 * Shallow equality helper to avoid unnecessary React state updates when
 * MutationObserver fires for unrelated DOM changes.
 */
export function areTocHeadingsEqual(
  prev: TocHeadingItem[],
  next: TocHeadingItem[]
): boolean {
  if (prev.length !== next.length) return false;
  for (let i = 0; i < prev.length; i += 1) {
    if (
      prev[i].id !== next[i].id ||
      prev[i].text !== next[i].text ||
      prev[i].level !== next[i].level
    ) {
      return false;
    }
  }
  return true;
}
