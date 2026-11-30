import React from 'react';
import {
  motion,
  useReducedMotion,
  type Transition,
  type Variants,
} from 'framer-motion';

export const FADE_IN_UP_EASE: [number, number, number, number] = [
  0.22, 1, 0.36, 1,
];

/**
 * Triggers smoothly once an element enters 48px inside the viewport while using
 * `amount: 'some'` so tall cards on mobile viewports never remain hidden.
 */
export const FADE_IN_UP_VIEWPORT = {
  once: true,
  amount: 'some' as const,
  margin: '0px 0px -48px 0px',
};

export function getStaggerDelay(
  index: number,
  step = 0.075,
  maxDelay = 0.3
): number {
  return Math.min(Math.max(0, index) * step, maxDelay);
}

type MotionContainerTag = 'div' | 'header' | 'article' | 'section';

interface FadeInUpProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  distance?: number;
  /** Optional subtle starting scale (e.g. 0.985) for feature cards and banners. */
  initialScale?: number;
  as?: MotionContainerTag;
  id?: string;
}

const MOTION_ELEMENTS = {
  div: motion.div,
  header: motion.header,
  article: motion.article,
  section: motion.section,
} as const;

/**
 * Reusable scroll-triggered fade-in-up entry animation wrapper for section headers
 * and feature cards. Respects prefers-reduced-motion via both root MotionConfig
 * and explicit useReducedMotion guard.
 */
export const FadeInUp: React.FC<FadeInUpProps> = ({
  children,
  className,
  delay = 0,
  duration = 0.5,
  distance = 20,
  initialScale = 1,
  as = 'div',
  id,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const Component = MOTION_ELEMENTS[as];
  const transition: Transition = {
    duration: prefersReducedMotion ? 0.2 : duration,
    delay: prefersReducedMotion ? 0 : delay,
    ease: FADE_IN_UP_EASE,
  };

  return (
    <Component
      id={id}
      className={className}
      initial={
        prefersReducedMotion
          ? { opacity: 0 }
          : { opacity: 0, y: distance, scale: initialScale }
      }
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={FADE_IN_UP_VIEWPORT}
      transition={transition}
    >
      {children}
    </Component>
  );
};

interface SectionHeaderRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  /** Renders a subtle gold accent rule that sweeps horizontally beneath the eyebrow. */
  accentRule?: boolean;
}

/**
 * Scroll-triggered editorial entrance for home page section headers.
 * Gently rises into place with crisp deceleration and optional hairline gold sweep.
 */
export const SectionHeaderReveal: React.FC<SectionHeaderRevealProps> = ({
  children,
  className,
  delay = 0,
  accentRule = false,
}) => {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.header
      className={className}
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={FADE_IN_UP_VIEWPORT}
      transition={{
        duration: prefersReducedMotion ? 0.2 : 0.54,
        delay: prefersReducedMotion ? 0 : delay,
        ease: FADE_IN_UP_EASE,
      }}
    >
      {children}
      {accentRule && (
        <motion.span
          aria-hidden="true"
          className="block h-[2px] w-12 mt-3 rounded-full bg-gradient-to-r from-[#C8921F] to-[#E0A82E] origin-left"
          initial={prefersReducedMotion ? { opacity: 1 } : { scaleX: 0, opacity: 0 }}
          whileInView={{ scaleX: 1, opacity: 1 }}
          viewport={FADE_IN_UP_VIEWPORT}
          transition={{
            duration: 0.48,
            delay: prefersReducedMotion ? 0 : delay + 0.14,
            ease: FADE_IN_UP_EASE,
          }}
        />
      )}
    </motion.header>
  );
};

interface StaggerCardGridProps {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  delayChildren?: number;
}

/**
 * Coordinates subtle staggered scroll-entry animations across feature card grids.
 */
export const StaggerCardGrid: React.FC<StaggerCardGridProps> = ({
  children,
  className,
  stagger = 0.085,
  delayChildren = 0.04,
}) => {
  const prefersReducedMotion = useReducedMotion();

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: prefersReducedMotion
        ? { staggerChildren: 0, delayChildren: 0 }
        : { staggerChildren: stagger, delayChildren },
    },
  };

  return (
    <motion.div
      className={className}
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={FADE_IN_UP_VIEWPORT}
    >
      {children}
    </motion.div>
  );
};

interface FeatureCardMotionProps {
  children: React.ReactNode;
  className?: string;
  as?: MotionContainerTag;
  delay?: number;
  /** When inside a <StaggerCardGrid>, inherits parent stagger variants automatically. */
  inStaggerGroup?: boolean;
  /** Adds a subtle, compositor-only hover elevation on pointer devices. */
  hoverLift?: boolean;
}

/**
 * Subtle scroll-entry animation for feature, vertical, package, and insight cards.
 * Uses GPU-only opacity + transform (translateY + micro-scale) for 60fps smoothness.
 */
export const FeatureCardMotion: React.FC<FeatureCardMotionProps> = ({
  children,
  className,
  as = 'article',
  delay = 0,
  inStaggerGroup = false,
  hoverLift = true,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const Component = MOTION_ELEMENTS[as];

  const cardVariants: Variants = {
    hidden: prefersReducedMotion
      ? { opacity: 0 }
      : { opacity: 0, y: 22, scale: 0.985 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: prefersReducedMotion ? 0.2 : 0.5,
        delay: inStaggerGroup || prefersReducedMotion ? 0 : delay,
        ease: FADE_IN_UP_EASE,
      },
    },
  };

  const hoverProps =
    hoverLift && !prefersReducedMotion
      ? {
          whileHover: {
            y: -3,
            transition: { duration: 0.22, ease: FADE_IN_UP_EASE },
          },
        }
      : {};

  if (inStaggerGroup) {
    return (
      <Component className={className} variants={cardVariants} {...hoverProps}>
        {children}
      </Component>
    );
  }

  return (
    <Component
      className={className}
      variants={cardVariants}
      initial="hidden"
      whileInView="visible"
      viewport={FADE_IN_UP_VIEWPORT}
      {...hoverProps}
    >
      {children}
    </Component>
  );
};
