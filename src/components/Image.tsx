import { forwardRef, type ImgHTMLAttributes } from 'react';
import { resolveImagePerformanceAttrs } from '../utils/imagePerformance';

export interface ImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'loading' | 'decoding' | 'fetchPriority'> {
  /**
   * Set to `true` only for primary above-the-fold hero / LCP imagery.
   * All non-hero images automatically receive `loading="lazy"` and `decoding="async"`.
   */
  isHero?: boolean;
  /** Convenience alias for `isHero`. */
  priority?: boolean;
  /** Optional explicit override for the native `loading` attribute. */
  loading?: 'eager' | 'lazy';
  /** Optional explicit override for the native `decoding` attribute. */
  decoding?: 'sync' | 'async' | 'auto';
  /** Optional explicit override for the native `fetchPriority` attribute. */
  fetchPriority?: 'high' | 'low' | 'auto';
}

/**
 * Custom Image component optimized for Core Web Vitals (LCP, CLS & main-thread decode).
 * Automatically applies `loading="lazy"` and `decoding="async"` to all non-hero images,
 * while promoting hero imagery (`isHero` / `priority`) to `loading="eager"`, `decoding="sync"`,
 * and `fetchPriority="high"`.
 */
export const Image = forwardRef<HTMLImageElement, ImageProps>(function Image(
  {
    isHero = false,
    priority = false,
    loading,
    decoding,
    fetchPriority,
    referrerPolicy = 'no-referrer',
    alt,
    ...rest
  },
  ref
) {
  const perfAttrs = resolveImagePerformanceAttrs({
    isHero,
    priority,
    loading,
    decoding,
    fetchPriority,
  });

  return (
    <img
      ref={ref}
      alt={alt}
      loading={perfAttrs.loading}
      decoding={perfAttrs.decoding}
      fetchPriority={perfAttrs.fetchPriority}
      referrerPolicy={referrerPolicy}
      {...rest}
    />
  );
});

export default Image;
