import { useEffect, useRef, useState } from 'react';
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
  /** Optional explicit override for fetchPriority (e.g. from HeroImageLoader). */
  fetchPriority?: 'high' | 'low' | 'auto';
  /** Optional explicit override for decoding (e.g. sync on desktop, async on mobile). */
  decoding?: 'sync' | 'async' | 'auto';
  width?: number;
  height?: number;
  className?: string;
  pictureClassName?: string;
  fallbackTitle?: string;
}

/**
 * Delivers viewport-appropriate responsive imagery via `<picture>` + `srcset` + `sizes`
 * (WebP primary source with progressive JPEG fallback) with a smooth shimmer backdrop
 * for below-the-fold cards so dynamic imagery loads cleanly with zero layout shift.
 */
export function ResponsiveImage({
  src,
  alt,
  sizes,
  preset = 'hero',
  variants,
  isHero = false,
  priority = false,
  fetchPriority,
  decoding,
  width,
  height,
  className = '',
  pictureClassName = 'block w-full h-full',
  fallbackTitle = 'TiyaSo Advisory Consultation',
}: ResponsiveImageProps) {
  const heroFlag = Boolean(isHero || priority);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(heroFlag);

  // Reset failure/loading state if src changes and immediately settle cached images
  useEffect(() => {
    setFailed(false);
    if (heroFlag) {
      setLoaded(true);
      return;
    }
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src, heroFlag]);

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

  const imgElement = (
    <Image
      ref={imgRef}
      isHero={heroFlag}
      fetchPriority={fetchPriority}
      decoding={decoding}
      src={resolved.fallbackSrc}
      srcSet={resolved.fallbackSrcSet}
      sizes={resolved.fallbackSrcSet ? computedSizes : undefined}
      alt={alt}
      width={imgWidth}
      height={imgHeight}
      onLoad={() => setLoaded(true)}
      onError={() => {
        setFailed(true);
        setLoaded(true);
      }}
      className={`${className} ${
        heroFlag
          ? ''
          : `transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`
      }`}
    />
  );

  const mediaNode = resolved.webpSrcSet ? (
    <picture className={pictureClassName}>
      <source
        type="image/webp"
        srcSet={resolved.webpSrcSet}
        sizes={computedSizes}
      />
      {imgElement}
    </picture>
  ) : (
    imgElement
  );

  if (heroFlag) {
    return mediaNode;
  }

  return (
    <div className="relative w-full h-full">
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 tiyaso-shimmer pointer-events-none"
        />
      )}
      {mediaNode}
    </div>
  );
}
