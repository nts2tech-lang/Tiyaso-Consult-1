import {
  ResponsiveImage,
  type ResponsiveImageProps,
} from './ResponsiveImage';

export type SafeImageProps = ResponsiveImageProps;

/**
 * Backward-compatible alias delegating to ResponsiveImage so all image renders
 * benefit automatically from multi-resolution srcset and WebP delivery.
 */
export function SafeImage(props: SafeImageProps) {
  return <ResponsiveImage {...props} />;
}
