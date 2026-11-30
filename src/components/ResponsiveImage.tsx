import { useEffect, useState } from 'react';
import { Building2 } from 'lucide-react';
import {
  resolveImageSizes,
  resolveResponsiveImageSources,
  type ResponsiveImagePreset,
  type ResponsiveImageVariant,
} from '../utils/responsiveImages';
import { Image } from './Image';

export interface ResponsiveImageProps {
  src: string;
  alt: string;
  /** Optional explicit CSS `sizes` attribute; falls back to `preset` breakpoints. */
  sizes?: string;
  /** Layout preset mapping to mobile/tablet/desktop viewport `sizes`. */
  preset?: ResponsiveImagePreset;
  /** Optional explicit multi-width variants overriding the built-in manifest. */
  variants?: ResponsiveImageVariant[];
  /** Marks above-the-fold hero / LCP imagery as eager + high fetchPriority. */
  isHero?: boolean;
  /** Alias for `isHero` marking above-the-fold LCP imagery as eager + high fetchPriority. */
  priority?: boolean;
  width?: number;
  height?: number;
  className?: string;
  pictureClassName?: string;
  fallbackTitle?: string;
}

/**
 * Delivers viewport-appropriate responsive imagery via `<picture>` + `srcset` + `sizes`
 * (WebP primary source with progressive JPEG fallback) to optimize mobile, tablet, and
 * desktop LCP across all service, home, about, and blog pages.
 */
export function ResponsiveImage({
  src,
  alt,
  sizes,
  preset = 'hero',
  variants,
  isHero = false,
  priority = false,
  width,
  height,
  className = '',
  pictureClassName = 'block w-full h-full',
  fallbackTitle = 'TiyaSo Advisory Consultation',
}: ResponsiveImageProps) {
  const [failed, setFailed] = useState(false);

  // Reset failure state if src changes (e.g. hero slider slide transition)
  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0B2559] via-[#123375] to-[#061229] text-white/90 p-6 ${className}`}
      >
        <Building2 className="w-8 h-8 text-[#E0A82E] mb-2" aria-hidden="true" />
        <span className="text-sm font-medium text-center">{fallbackTitle}</span>
      </div>
    );
  }

  const resolved = resolveResponsiveImageSources(src, variants);
  const computedSizes = resolveImageSizes(sizes, preset);
  const imgWidth = width ?? resolved.intrinsicWidth;
  const imgHeight = height ?? resolved.intrinsicHeight;
  const heroFlag = Boolean(isHero || priority);

  const imgElement = (
    <Image
      isHero={heroFlag}
      src={resolved.fallbackSrc}
      srcSet={resolved.fallbackSrcSet}
      sizes={resolved.fallbackSrcSet ? computedSizes : undefined}
      alt={alt}
      width={imgWidth}
      height={imgHeight}
      onError={() => setFailed(true)}
      className={className}
    />
  );

  if (resolved.webpSrcSet) {
    return (
      <picture className={pictureClassName}>
        <source
          type="image/webp"
          srcSet={resolved.webpSrcSet}
          sizes={computedSizes}
        />
        {imgElement}
      </picture>
    );
  }

  return imgElement;
}
