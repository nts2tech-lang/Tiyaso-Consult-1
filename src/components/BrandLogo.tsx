import {
  isDefaultBrandLogo,
  resolveBrandLogoSrc,
} from '../utils/brandLogo';
import { Image } from './Image';

export interface BrandLogoProps {
  logoDataUrl?: string | null;
  alt: string;
  /**
   * - `auto`: switches cleanly between light (Navy & Gold) and dark (White & Yellow) via Tailwind dark mode with zero flash.
   * - `light`: always renders the original Navy & Gold transparent mark.
   * - `dark`: always renders the White & Yellow transparent mark (ideal for dark navy footers).
   */
  surface?: 'auto' | 'light' | 'dark';
  width?: number;
  height?: number;
  className?: string;
  isHero?: boolean;
}

export function BrandLogo({
  logoDataUrl,
  alt,
  surface = 'auto',
  width = 210,
  height = 101,
  className = 'h-9 lg:h-11 w-auto object-contain',
  isHero = false,
}: BrandLogoProps) {
  const useDualThemeAssets = surface === 'auto' && isDefaultBrandLogo(logoDataUrl);

  if (useDualThemeAssets) {
    return (
      <>
        <Image
          isHero={isHero}
          src={resolveBrandLogoSrc(logoDataUrl, 'light')}
          alt={alt}
          width={width}
          height={height}
          className={`block dark:hidden ${className}`}
        />
        <Image
          isHero={isHero}
          src={resolveBrandLogoSrc(logoDataUrl, 'dark')}
          alt={alt}
          width={width}
          height={height}
          className={`hidden dark:block ${className}`}
        />
      </>
    );
  }

  const targetSurface = surface === 'dark' ? 'dark' : 'light';
  return (
    <Image
      isHero={isHero}
      src={resolveBrandLogoSrc(logoDataUrl, targetSurface)}
      alt={alt}
      width={width}
      height={height}
      className={className}
    />
  );
}

export default BrandLogo;
