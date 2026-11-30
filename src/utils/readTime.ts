import type { BlogPost, FaqItem, ServiceItem, VerticalMeta } from '../types/advisory';

export const DEFAULT_WORDS_PER_MINUTE = 200;

export interface ReadTimeEstimate {
  wordCount: number;
  minutes: number;
  wpm: number;
  label: string;
}

/**
 * Strips basic HTML tags and Markdown syntax so word counts reflect
 * actual human-readable copy rather than formatting tokens.
 */
export function stripFormattingSyntax(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[`*_~#>]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Counts readable words across a string or list of text segments.
 * Supports Latin, digits, and Unicode scripts (including Hindi/Devanagari).
 */
export function countWords(
  input: string | ReadonlyArray<string | null | undefined>
): number {
  const combined: string =
    typeof input === 'string'
      ? input
      : input
          .filter(
            (part): part is string =>
              typeof part === 'string' && part.trim().length > 0
          )
          .join(' ');

  if (!combined) return 0;

  const cleaned = stripFormattingSyntax(combined);
  if (!cleaned) return 0;

  const tokens = cleaned.split(/\s+/);
  let total = 0;
  for (const token of tokens) {
    if (/[\p{L}\p{N}]/u.test(token)) {
      total += 1;
    }
  }
  return total;
}

/**
 * Estimates reading time in minutes by dividing word count by average reading speed (default 200 WPM).
 */
export function estimateReadTime(
  input: string | ReadonlyArray<string | null | undefined>,
  wordsPerMinute = DEFAULT_WORDS_PER_MINUTE
): ReadTimeEstimate {
  const safeWpm =
    Number.isFinite(wordsPerMinute) && wordsPerMinute > 0
      ? Math.round(wordsPerMinute)
      : DEFAULT_WORDS_PER_MINUTE;
  const wordCount = countWords(input);
  const minutes = Math.max(1, Math.ceil(wordCount / safeWpm));

  return {
    wordCount,
    minutes,
    wpm: safeWpm,
    label: `${minutes} min read`,
  };
}

/**
 * Estimates read time for a full blog guide including title, excerpt, body, FAQs, and references.
 */
export function estimateBlogPostReadTime(
  post: Pick<BlogPost, 'title' | 'excerpt' | 'content' | 'faqs' | 'references'>,
  wordsPerMinute = DEFAULT_WORDS_PER_MINUTE
): ReadTimeEstimate {
  const segments: Array<string | undefined> = [
    post.title,
    post.excerpt,
    post.content,
  ];

  if (post.faqs) {
    for (const faq of post.faqs) {
      segments.push(faq.question, faq.answer);
    }
  }

  if (post.references) {
    for (const ref of post.references) {
      segments.push(ref);
    }
  }

  return estimateReadTime(segments, wordsPerMinute);
}

/**
 * Estimates read time for a service vertical landing page across its overview,
 * engagement pillars, statutory notes, full service directory, and vertical FAQs.
 */
export function estimateVerticalPageReadTime(
  meta: Pick<
    VerticalMeta,
    | 'title'
    | 'hindiSubtitle'
    | 'description'
    | 'aboutPractice'
    | 'quickAnswer'
    | 'highlights'
    | 'idealFor'
    | 'complianceNote'
  >,
  services: ReadonlyArray<Pick<ServiceItem, 'title' | 'summary' | 'subCategory'>>,
  faqs: ReadonlyArray<Pick<FaqItem, 'question' | 'answer'>> = [],
  wordsPerMinute = DEFAULT_WORDS_PER_MINUTE
): ReadTimeEstimate {
  const segments: Array<string | undefined> = [
    meta.title,
    meta.hindiSubtitle,
    meta.description,
    meta.aboutPractice,
    meta.quickAnswer,
    meta.complianceNote,
    ...(meta.highlights ?? []),
    ...(meta.idealFor ?? []),
  ];

  for (const svc of services) {
    segments.push(svc.subCategory, svc.title, svc.summary);
  }

  for (const faq of faqs) {
    segments.push(faq.question, faq.answer);
  }

  return estimateReadTime(segments, wordsPerMinute);
}
