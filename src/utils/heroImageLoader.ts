import {
  RESPONSIVE_IMAGE_MANIFEST,
  type ResponsiveImagePreset,
  type ResponsiveImageVariant,
  buildSrcSetString,
  resolveImageSizes,
  resolveResponsiveImageSources,
} from './responsiveImages';

export type HeroViewportTier = 'mobile' | 'tablet' | 'desktop';

export const HERO_VIEWPORT_BREAKPOINTS = {
  mobileMax: 639,
  tabletMax: 1023,
} as const;

export const DEFAULT_HERO_PRELOAD_LINK_ID = 'tiyaso-dynamic-hero-preload';

export interface HeroPreloadOptions {
  /** Current viewport width in CSS pixels (defaults to 1280 if unavailable) */
  viewportWidth?: number;
  /** Window devicePixelRatio (defaults to 1) */
  devicePixelRatio?: number;
  /** Responsive layout preset used to calculate `sizes` */
  preset?: ResponsiveImagePreset;
  /** Explicit `sizes` attribute override */
  sizes?: string;
  /** True when user/browser signals Save-Data mode */
  saveData?: boolean;
  /** Optional Network Information effectiveType ('slow-2g' | '2g' | '3g' | '4g') */
  effectiveConnectionType?: string;
  /** Prefer WebP preload variant when available (default: true) */
  preferWebp?: boolean;
  /** Optional custom multi-width variants overriding the manifest */
  variants?: ResponsiveImageVariant[];
}

export interface HeroPreloadStrategy {
  tier: HeroViewportTier;
  href: string;
  imageSrcSet?: string;
  imageSizes: string;
  type?: string;
  fetchPriority: 'high' | 'auto' | 'low';
  loading: 'eager' | 'lazy';
  decoding: 'sync' | 'async';
  selectedWidth?: number;
  /** Filtered responsive variants appropriate for this viewport tier */
  scopedVariants?: ResponsiveImageVariant[];
  /** CSS media query scoping the preload link to this viewport tier */
  media: string;
  /** True when Save-Data or slow connection downscaled the hero asset */
  dataSaverConstrained: boolean;
}

/**
 * Classifies a viewport width into mobile, tablet, or desktop tiers matching Tailwind breakpoints.
 */
export function classifyHeroViewportTier(viewportWidth: number): HeroViewportTier {
  const safeWidth =
    Number.isFinite(viewportWidth) && viewportWidth > 0 ? viewportWidth : 1280;
  if (safeWidth <= HERO_VIEWPORT_BREAKPOINTS.mobileMax) {
    return 'mobile';
  }
  if (safeWidth <= HERO_VIEWPORT_BREAKPOINTS.tabletMax) {
    return 'tablet';
  }
  return 'desktop';
}

function isConstrainedNetwork(
  saveData?: boolean,
  effectiveConnectionType?: string
): boolean {
  if (saveData) return true;
  const ect = (effectiveConnectionType ?? '').toLowerCase().trim();
  return ect === 'slow-2g' || ect === '2g';
}

function getTierMediaQuery(tier: HeroViewportTier): string {
  if (tier === 'mobile') {
    return `(max-width: ${HERO_VIEWPORT_BREAKPOINTS.mobileMax}px)`;
  }
  if (tier === 'tablet') {
    return `(min-width: ${HERO_VIEWPORT_BREAKPOINTS.mobileMax + 1}px) and (max-width: ${HERO_VIEWPORT_BREAKPOINTS.tabletMax}px)`;
  }
  return `(min-width: ${HERO_VIEWPORT_BREAKPOINTS.tabletMax + 1}px)`;
}

function normalizeLookupKey(src: string): string {
  const clean = (src || '').trim().split('?')[0].split('#')[0];
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean) || clean.startsWith('data:')) {
    return clean;
  }
  return clean.startsWith('/') ? clean : `/${clean}`;
}

/**
 * Computes the optimal hero image preload & delivery strategy for the current viewport:
 * - Desktop (>= 1024px): highest-resolution variant (1376w/1200w) at fetchPriority="high", decoding="sync"
 * - Tablet (640px–1023px): tablet-scaled variant (880w, or high-res on 2x screens) at fetchPriority="high"
 * - Mobile (< 640px): appropriately scaled mobile variant (480w on 1x/Save-Data, capped at 880w on high-DPR phones),
 *   preventing over-fetching of large desktop hero binaries on mobile connections.
 */
export function resolveHeroPreloadStrategy(
  src: string,
  options: HeroPreloadOptions = {}
): HeroPreloadStrategy | null {
  const trimmedSrc = (src || '').trim();
  if (!trimmedSrc) return null;

  const viewportWidth = options.viewportWidth ?? 1280;
  const dpr =
    Number.isFinite(options.devicePixelRatio) && (options.devicePixelRatio ?? 0) > 0
      ? Math.min(3, options.devicePixelRatio!)
      : 1;
  const tier = classifyHeroViewportTier(viewportWidth);
  const dataSaverConstrained = isConstrainedNetwork(
    options.saveData,
    options.effectiveConnectionType
  );
  const preferWebp = options.preferWebp ?? true;
  const preset = options.preset ?? 'hero';
  const baseSizes = resolveImageSizes(options.sizes, preset);
  const media = getTierMediaQuery(tier);

  const manifestEntry = RESPONSIVE_IMAGE_MANIFEST[normalizeLookupKey(trimmedSrc)];
  const rawVariants =
    options.variants && options.variants.length > 0
      ? options.variants
      : manifestEntry?.variants;

  // External / non-manifest URLs still receive viewport-tuned fetchPriority & decoding
  if (!rawVariants || rawVariants.length === 0) {
    const resolved = resolveResponsiveImageSources(trimmedSrc);
    return {
      tier,
      href: resolved.fallbackSrc || trimmedSrc,
      imageSizes: baseSizes,
      fetchPriority:
        tier === 'desktop'
          ? 'high'
          : dataSaverConstrained
            ? 'auto'
            : 'high',
      loading: 'eager',
      decoding: tier === 'desktop' ? 'sync' : 'async',
      media,
      dataSaverConstrained,
    };
  }

  const sorted = [...rawVariants].sort((a, b) => a.width - b.width);
  const smallest = sorted[0];
  const middle = sorted[Math.min(1, sorted.length - 1)] ?? smallest;
  const largest = sorted[sorted.length - 1];

  let selectedVariant: ResponsiveImageVariant;
  let scopedVariants: ResponsiveImageVariant[];
  let imageSizes = baseSizes;

  if (tier === 'desktop') {
    if (dataSaverConstrained) {
      selectedVariant = middle;
      scopedVariants = sorted.filter((v) => v.width <= middle.width);
    } else {
      selectedVariant = largest;
      scopedVariants = sorted;
    }
  } else if (tier === 'tablet') {
    if (dataSaverConstrained) {
      selectedVariant = smallest;
      scopedVariants = [smallest];
    } else if (dpr >= 2) {
      selectedVariant = largest;
      scopedVariants = sorted;
    } else {
      selectedVariant = middle;
      scopedVariants = sorted.filter((v) => v.width <= middle.width);
    }
  } else {
    // Mobile (< 640px): never over-fetch desktop 1376w binary on small viewports
    if (dataSaverConstrained || dpr <= 1.25) {
      selectedVariant = smallest;
      scopedVariants = [smallest];
      imageSizes = `${smallest.width}px`;
    } else {
      selectedVariant = middle;
      scopedVariants = sorted.filter((v) => v.width <= middle.width);
      imageSizes = `(max-width: ${HERO_VIEWPORT_BREAKPOINTS.mobileMax}px) 100vw, ${middle.width}px`;
    }
  }

  const useWebp = Boolean(preferWebp && selectedVariant.webp);
  const href = useWebp ? selectedVariant.webp! : selectedVariant.jpg;
  const srcSetEntries = scopedVariants
    .map((v) => ({
      url: useWebp ? v.webp || v.jpg : v.jpg,
      width: v.width,
    }))
    .filter((entry) => Boolean(entry.url));

  const fetchPriority: 'high' | 'auto' | 'low' =
    tier === 'desktop' && !dataSaverConstrained
      ? 'high'
      : dataSaverConstrained
        ? 'auto'
        : 'high';

  return {
    tier,
    href,
    imageSrcSet: srcSetEntries.length > 0 ? buildSrcSetString(srcSetEntries) : undefined,
    imageSizes,
    type: useWebp ? 'image/webp' : 'image/jpeg',
    fetchPriority,
    loading: 'eager',
    decoding: tier === 'desktop' && !dataSaverConstrained ? 'sync' : 'async',
    selectedWidth: selectedVariant.width,
    scopedVariants,
    media,
    dataSaverConstrained,
  };
}

interface NetworkInfoLike {
  saveData?: boolean;
  effectiveType?: string;
}

/**
 * Reads live browser viewport & network capability hints safely.
 */
export function readRuntimeViewportHints(): Pick<
  HeroPreloadOptions,
  'viewportWidth' | 'devicePixelRatio' | 'saveData' | 'effectiveConnectionType'
> {
  if (typeof window === 'undefined') {
    return {
      viewportWidth: 1280,
      devicePixelRatio: 1,
      saveData: false,
      effectiveConnectionType: undefined,
    };
  }

  const nav = navigator as Navigator & { connection?: NetworkInfoLike };
  return {
    viewportWidth: window.innerWidth || 1280,
    devicePixelRatio: window.devicePixelRatio || 1,
    saveData: Boolean(nav.connection?.saveData),
    effectiveConnectionType: nav.connection?.effectiveType,
  };
}

/**
 * Idempotently injects or updates a `<link rel="preload" as="image">` tag in `document.head`
 * tailored to the resolved hero preload strategy.
 */
export function syncHeroPreloadLink(
  strategy: HeroPreloadStrategy | null,
  linkId = DEFAULT_HERO_PRELOAD_LINK_ID,
  doc?: Document
): HTMLLinkElement | null {
  const targetDoc = doc ?? (typeof document !== 'undefined' ? document : undefined);
  if (!targetDoc?.head) return null;

  let link = targetDoc.getElementById(linkId) as HTMLLinkElement | null;

  if (!strategy || !strategy.href) {
    if (link) link.remove();
    return null;
  }

  if (!link) {
    link = targetDoc.createElement('link');
    link.id = linkId;
    link.setAttribute('rel', 'preload');
    link.setAttribute('as', 'image');
    targetDoc.head.appendChild(link);
  }

  link.setAttribute('href', strategy.href);
  link.setAttribute('fetchpriority', strategy.fetchPriority);
  link.setAttribute('media', strategy.media);

  if (strategy.type) {
    link.setAttribute('type', strategy.type);
  } else {
    link.removeAttribute('type');
  }

  if (strategy.imageSrcSet) {
    link.setAttribute('imagesrcset', strategy.imageSrcSet);
    link.setAttribute('imagesizes', strategy.imageSizes);
  } else {
    link.removeAttribute('imagesrcset');
    link.removeAttribute('imagesizes');
  }

  return link;
}

const warmedHeroUrls = new Set<string>();

/**
 * Imperatively pre-warms a secondary or upcoming hero image (e.g. next carousel slide)
 * using the viewport-scaled variant at lower/auto priority so it never contends with LCP.
 */
export function warmHeroImageAsset(
  src: string,
  options: Omit<HeroPreloadOptions, 'viewportWidth' | 'devicePixelRatio'> = {}
): HeroPreloadStrategy | null {
  const hints = readRuntimeViewportHints();
  const strategy = resolveHeroPreloadStrategy(src, {
    ...hints,
    ...options,
  });

  if (!strategy || !strategy.href || strategy.dataSaverConstrained) {
    return strategy;
  }

  if (typeof window !== 'undefined' && !warmedHeroUrls.has(strategy.href)) {
    warmedHeroUrls.add(strategy.href);
    const img = new window.Image();
    img.decoding = 'async';
    img.src = strategy.href;
  }

  return strategy;
}
