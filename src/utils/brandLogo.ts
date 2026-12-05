import {
  DEFAULT_LOGO_DARK_PATH,
  DEFAULT_LOGO_LIGHT_PATH,
  DEFAULT_LOGO_PATH,
} from '../data/catalog';

export type BrandLogoSurface = 'light' | 'dark';

const DEFAULT_LOGO_VARIANTS = new Set<string>([
  '',
  DEFAULT_LOGO_PATH,
  DEFAULT_LOGO_LIGHT_PATH,
  DEFAULT_LOGO_DARK_PATH,
]);

/**
 * Returns true when the configured logo URL represents the official built-in
 * TiyaSo Advisory Consultation logo (including legacy persisted paths).
 */
export function isDefaultBrandLogo(logoDataUrl?: string | null): boolean {
  const normalized = (logoDataUrl ?? '').trim();
  return DEFAULT_LOGO_VARIANTS.has(normalized);
}

/**
 * Resolves the appropriate transparent logo asset for a given background surface:
 * - Light surfaces keep the original Navy & Gold transparent mark.
 * - Dark surfaces (dark header & dark footer) use the high-contrast White & Yellow transparent mark.
 * - Custom admin-uploaded logos are preserved as-is.
 */
export function resolveBrandLogoSrc(
  logoDataUrl: string | undefined | null,
  surface: BrandLogoSurface
): string {
  const normalized = (logoDataUrl ?? '').trim();
  if (!isDefaultBrandLogo(normalized)) {
    return normalized;
  }
  return surface === 'dark' ? DEFAULT_LOGO_DARK_PATH : DEFAULT_LOGO_LIGHT_PATH;
}
