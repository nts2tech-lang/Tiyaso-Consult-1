/**
 * Safe, pure text-segmentation utilities for highlighting search query matches
 * inside SearchModal results without raw HTML injection.
 */

export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Extracts normalized, deduplicated search terms from a user query, ordered
 * longest-first so longer tokens take precedence over shorter substrings.
 */
export function extractSearchTerms(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const tokens = trimmed
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);

  // Include the full phrase first if multi-word, followed by individual terms
  const candidates = tokens.length > 1 ? [trimmed, ...tokens] : tokens;
  const seen = new Set<string>();
  const unique: string[] = [];

  for (const candidate of candidates) {
    const lower = candidate.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      unique.push(candidate);
    }
  }

  return unique.sort((a, b) => b.length - a.length);
}

/**
 * Splits `text` into alternating plain and highlighted segments matching the
 * search `query` (case-insensitive, regex-safe).
 */
export function splitHighlightedSegments(
  text: string,
  query: string
): HighlightSegment[] {
  if (!text) return [];
  const terms = extractSearchTerms(query);
  if (terms.length === 0) {
    return [{ text, highlighted: false }];
  }

  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  const segments: HighlightSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(pattern)) {
    const matchIndex = match.index ?? -1;
    const matchText = match[0];
    if (matchIndex < 0 || !matchText) continue;

    if (matchIndex > lastIndex) {
      segments.push({
        text: text.slice(lastIndex, matchIndex),
        highlighted: false,
      });
    }
    segments.push({
      text: matchText,
      highlighted: true,
    });
    lastIndex = matchIndex + matchText.length;
  }

  if (lastIndex < text.length) {
    segments.push({
      text: text.slice(lastIndex),
      highlighted: false,
    });
  }

  return segments.length > 0 ? segments : [{ text, highlighted: false }];
}

/**
 * Produces a concise excerpt centered around the earliest search match when
 * `text` exceeds `maxLength`, ensuring highlighted terms remain visible.
 */
export function buildFocusedExcerpt(
  text: string,
  query: string,
  maxLength = 150
): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;

  const terms = extractSearchTerms(query);
  const lowerText = normalized.toLowerCase();

  let firstMatchIndex = -1;
  for (const term of terms) {
    const idx = lowerText.indexOf(term.toLowerCase());
    if (idx !== -1 && (firstMatchIndex === -1 || idx < firstMatchIndex)) {
      firstMatchIndex = idx;
    }
  }

  if (firstMatchIndex === -1 || firstMatchIndex < maxLength - 35) {
    return `${normalized.slice(0, maxLength - 1).trimEnd()}…`;
  }

  const leadingContext = Math.floor(maxLength * 0.35);
  let start = Math.max(0, firstMatchIndex - leadingContext);
  if (start > 0) {
    const nextSpace = normalized.indexOf(' ', start);
    if (nextSpace !== -1 && nextSpace < firstMatchIndex) {
      start = nextSpace + 1;
    }
  }

  let end = Math.min(normalized.length, start + maxLength);
  if (end < normalized.length) {
    const prevSpace = normalized.lastIndexOf(' ', end);
    if (prevSpace > firstMatchIndex) {
      end = prevSpace;
    }
  }

  const prefix = start > 0 ? '…' : '';
  const suffix = end < normalized.length ? '…' : '';
  return `${prefix}${normalized.slice(start, end).trim()}${suffix}`;
}
