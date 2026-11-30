import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_HERO_PRELOAD_LINK_ID,
  HERO_VIEWPORT_BREAKPOINTS,
  type HeroPreloadStrategy,
  readRuntimeViewportHints,
  resolveHeroPreloadStrategy,
  syncHeroPreloadLink,
  warmHeroImageAsset,
} from '../utils/heroImageLoader';
import type {
  ResponsiveImagePreset,
  ResponsiveImageVariant,
} from '../utils/responsiveImages';
import { ResponsiveImage, type ResponsiveImageProps } from './ResponsiveImage';

export interface UseHeroImageLoaderOptions {
  preset?: ResponsiveImagePreset;
  sizes?: string;
  variants?: ResponsiveImageVariant[];
  /** Optional custom `<link>` ID for head preload deduplication */
  preloadLinkId?: string;
  /** Optional secondary/upcoming hero image URL to warm gently at low priority */
  nextSrc?: string;
  /** Disable `<link rel="preload">` injection if only computing strategy */
  disableHeadPreload?: boolean;
}

/**
 * React hook that dynamically adapts the hero image preload strategy across
 * mobile, tablet, and desktop breakpoints (plus Save-Data network hints).
 */
export function useHeroImageLoader(
  src: string,
  options: UseHeroImageLoaderOptions = {}
): HeroPreloadStrategy | null {
  const {
    preset = 'hero',
    sizes,
    variants,
    preloadLinkId = DEFAULT_HERO_PRELOAD_LINK_ID,
    nextSrc,
    disableHeadPreload = false,
  } = options;

  const [viewportHints, setViewportHints] = useState(readRuntimeViewportHints);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const syncHints = () => setViewportHints(readRuntimeViewportHints());
    const tabletMq = window.matchMedia(
      `(min-width: ${HERO_VIEWPORT_BREAKPOINTS.mobileMax + 1}px)`
    );
    const desktopMq = window.matchMedia(
      `(min-width: ${HERO_VIEWPORT_BREAKPOINTS.tabletMax + 1}px)`
    );

    const subscribe = (mq: MediaQueryList) => {
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', syncHints);
        return () => mq.removeEventListener('change', syncHints);
      }
      mq.addListener(syncHints);
      return () => mq.removeListener(syncHints);
    };

    const unsubTablet = subscribe(tabletMq);
    const unsubDesktop = subscribe(desktopMq);

    return () => {
      unsubTablet();
      unsubDesktop();
    };
  }, []);

  const strategy = useMemo(
    () =>
      resolveHeroPreloadStrategy(src, {
        ...viewportHints,
        preset,
        sizes,
        variants,
      }),
    [src, viewportHints, preset, sizes, variants]
  );

  useEffect(() => {
    if (disableHeadPreload) return;
    syncHeroPreloadLink(strategy, preloadLinkId);
    return () => {
      syncHeroPreloadLink(null, preloadLinkId);
    };
  }, [strategy, preloadLinkId, disableHeadPreload]);

  // Gently pre-warm an optional upcoming slide using the viewport-scaled variant
  useEffect(() => {
    if (!nextSrc || nextSrc === src) return;
    const timer = window.setTimeout(() => {
      warmHeroImageAsset(nextSrc, { preset, sizes });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [nextSrc, src, preset, sizes]);

  return strategy;
}

export interface HeroImageLoaderProps
  extends Omit<ResponsiveImageProps, 'isHero' | 'priority'> {
  /** Optional custom `<link>` ID for head preload deduplication */
  preloadLinkId?: string;
  /** Optional upcoming slide image URL to pre-warm using the same viewport tier */
  nextSrc?: string;
  /** When true, only manages dynamic `<link rel="preload">` without rendering an image */
  preloadOnly?: boolean;
}

/**
 * Viewport-aware HeroImageLoader helper component.
 * Dynamically injects `<link rel="preload" as="image">` with high-resolution desktop
 * priority on wide screens while scoping mobile devices to appropriately scaled variants.
 */
export function HeroImageLoader({
  src,
  alt,
  preset = 'hero',
  sizes,
  variants,
  preloadLinkId,
  nextSrc,
  preloadOnly = false,
  ...rest
}: HeroImageLoaderProps) {
  const strategy = useHeroImageLoader(src, {
    preset,
    sizes,
    variants,
    preloadLinkId,
    nextSrc,
  });

  if (preloadOnly) {
    return null;
  }

  return (
    <ResponsiveImage
      src={src}
      alt={alt}
      preset={preset}
      sizes={strategy?.imageSizes ?? sizes}
      variants={strategy?.scopedVariants ?? variants}
      isHero={true}
      fetchPriority={strategy?.fetchPriority ?? 'high'}
      decoding={strategy?.decoding ?? 'sync'}
      {...rest}
    />
  );
}
