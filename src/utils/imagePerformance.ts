export interface ImagePerformanceOptions {
  /** Marks above-the-fold hero / LCP imagery so it loads eagerly with high priority. */
  isHero?: boolean;
  /** Alias for `isHero` for ergonomic compatibility with responsive image components. */
  priority?: boolean;
  /** Optional explicit override for HTML `loading` attribute. */
  loading?: 'eager' | 'lazy';
  /** Optional explicit override for HTML `decoding` attribute. */
  decoding?: 'sync' | 'async' | 'auto';
  /** Optional explicit override for HTML `fetchPriority` attribute. */
  fetchPriority?: 'high' | 'low' | 'auto';
}

export interface ResolvedImagePerformanceAttrs {
  loading: 'eager' | 'lazy';
  decoding: 'sync' | 'async' | 'auto';
  fetchPriority: 'high' | 'low' | 'auto';
}

/**
 * Resolves Core Web Vitals image loading and decoding attributes:
 * - Non-hero images (default): automatically enforce `loading="lazy"`,
 *   `decoding="async"`, and `fetchPriority="auto"` to protect LCP & main-thread paint.
 * - Hero / above-the-fold LCP images (`isHero` or `priority`): automatically enforce
 *   `loading="eager"`, `decoding="sync"`, and `fetchPriority="high"`.
 */
export function resolveImagePerformanceAttrs(
  options: ImagePerformanceOptions = {}
): ResolvedImagePerformanceAttrs {
  const isHeroImage = Boolean(options.isHero || options.priority);

  if (isHeroImage) {
    return {
      loading: options.loading ?? 'eager',
      decoding: options.decoding ?? 'sync',
      fetchPriority: options.fetchPriority ?? 'high',
    };
  }

  return {
    loading: options.loading ?? 'lazy',
    decoding: options.decoding ?? 'async',
    fetchPriority: options.fetchPriority ?? 'auto',
  };
}
