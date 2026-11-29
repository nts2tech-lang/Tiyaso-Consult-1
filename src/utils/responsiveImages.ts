/**
 * Pure responsive image manifest & srcset/sizes resolver for TiyaSo Advisory Consultation.
 * Maps bundled local assets to physically resized mobile (480w), tablet (880w), and
 * desktop (1200w / 1376w) WebP + progressive JPEG variants for fast LCP delivery.
 */

export type ResponsiveImagePreset =
  | 'hero'
  | 'card-half'
  | 'card-third'
  | 'article-hero'
  | 'split-feature';

export interface ResponsiveImageVariant {
  width: number;
  jpg: string;
  webp?: string;
}

export interface ResponsiveImageAssetEntry {
  intrinsicWidth: number;
  intrinsicHeight: number;
  variants: ResponsiveImageVariant[];
}

export const PRESET_SIZES: Record<ResponsiveImagePreset, string> = {
  hero: '100vw',
  'card-half': '(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 620px',
  'card-third': '(max-width: 767px) 84vw, (max-width: 1023px) 50vw, 400px',
  'article-hero': '(max-width: 767px) 100vw, 768px',
  'split-feature': '(max-width: 1023px) 100vw, 520px',
};

function makeLocalAssetEntry(
  baseName: string,
  desktopWidth: number,
  intrinsicHeight: number
): ResponsiveImageAssetEntry {
  const dir = '/src/assets/images/responsive';
  const widths = [480, 880, desktopWidth];
  return {
    intrinsicWidth: desktopWidth,
    intrinsicHeight,
    variants: widths.map((w) => ({
      width: w,
      jpg: `${dir}/${baseName}-${w}w.jpg`,
      webp: `${dir}/${baseName}-${w}w.webp`,
    })),
  };
}

export const RESPONSIVE_IMAGE_MANIFEST: Record<string, ResponsiveImageAssetEntry> = {
  '/src/assets/images/hero_business_growth_1795683093712.jpg': makeLocalAssetEntry(
    'hero_business_growth_1795683093712',
    1376,
    768
  ),
  '/src/assets/images/hero_playschool_setup_1795683095918.jpg': makeLocalAssetEntry(
    'hero_playschool_setup_1795683095918',
    1376,
    768
  ),
  '/src/assets/images/hero_election_warroom_1795683097715.jpg': makeLocalAssetEntry(
    'hero_election_warroom_1795683097715',
    1376,
    768
  ),
  '/src/assets/images/hero_ngo_impact_1795683097418.jpg': makeLocalAssetEntry(
    'hero_ngo_impact_1795683097418',
    1376,
    768
  ),
  '/src/assets/images/about_advisory_headquarters_1795683096035.jpg': makeLocalAssetEntry(
    'about_advisory_headquarters_1795683096035',
    1200,
    896
  ),
};

export interface ResolvedResponsiveImage {
  hasResponsiveVariants: boolean;
  webpSrcSet?: string;
  fallbackSrcSet?: string;
  fallbackSrc: string;
  intrinsicWidth?: number;
  intrinsicHeight?: number;
}

/**
 * Formats an array of { url, width } descriptors into a valid HTML srcset string
 * sorted ascending by pixel width.
 */
export function buildSrcSetString(
  entries: Array<{ url: string; width: number }>
): string {
  return [...entries]
    .filter((item) => item.url.trim().length > 0 && item.width > 0)
    .sort((a, b) => a.width - b.width)
    .map((item) => `${item.url.trim()} ${Math.round(item.width)}w`)
    .join(', ');
}

/**
 * Resolves the responsive `sizes` attribute from an explicit override or layout preset.
 */
export function resolveImageSizes(
  sizes?: string,
  preset: ResponsiveImagePreset = 'hero'
): string {
  const trimmed = (sizes || '').trim();
  if (trimmed) return trimmed;
  return PRESET_SIZES[preset] || PRESET_SIZES.hero;
}

/**
 * Normalizes a local asset path (stripping query/hash) for manifest lookup.
 */
function normalizeManifestKey(src: string): string {
  const clean = (src || '').trim().split('?')[0].split('#')[0];
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean) || clean.startsWith('data:')) {
    return clean;
  }
  return clean.startsWith('/') ? clean : `/${clean}`;
}

/**
 * Resolves WebP and JPEG srcset strings + default fallback src for any image URL.
 * Gracefully degrades for external URLs or admin-uploaded data URIs without inventing broken paths.
 */
export function resolveResponsiveImageSources(
  src: string,
  customVariants?: ResponsiveImageVariant[]
): ResolvedResponsiveImage {
  const trimmed = (src || '').trim();
  if (!trimmed) {
    return {
      hasResponsiveVariants: false,
      fallbackSrc: '',
    };
  }

  const manifestEntry = RESPONSIVE_IMAGE_MANIFEST[normalizeManifestKey(trimmed)];
  const variants =
    customVariants && customVariants.length > 0
      ? customVariants
      : manifestEntry?.variants;

  if (!variants || variants.length === 0) {
    return {
      hasResponsiveVariants: false,
      fallbackSrc: trimmed,
    };
  }

  const sorted = [...variants].sort((a, b) => a.width - b.width);
  const webpEntries = sorted
    .filter((v): v is ResponsiveImageVariant & { webp: string } => Boolean(v.webp))
    .map((v) => ({ url: v.webp, width: v.width }));
  const jpgEntries = sorted.map((v) => ({ url: v.jpg, width: v.width }));

  // Default fallback src uses the middle (tablet) or largest optimized JPEG variant
  const defaultVariant = sorted[Math.min(1, sorted.length - 1)] || sorted[sorted.length - 1];

  return {
    hasResponsiveVariants: true,
    webpSrcSet: webpEntries.length > 0 ? buildSrcSetString(webpEntries) : undefined,
    fallbackSrcSet: jpgEntries.length > 0 ? buildSrcSetString(jpgEntries) : undefined,
    fallbackSrc: defaultVariant?.jpg || trimmed,
    intrinsicWidth: manifestEntry?.intrinsicWidth,
    intrinsicHeight: manifestEntry?.intrinsicHeight,
  };
}
