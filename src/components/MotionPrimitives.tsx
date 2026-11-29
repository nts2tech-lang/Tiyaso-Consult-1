import React from 'react';
import { motion, type Transition } from 'framer-motion';

export const FADE_IN_UP_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const FADE_IN_UP_VIEWPORT = {
  once: true,
  amount: 'some' as const,
};

export function getStaggerDelay(index: number, step = 0.07, maxDelay = 0.28): number {
  return Math.min(Math.max(0, index) * step, maxDelay);
}

type MotionContainerTag = 'div' | 'header' | 'article' | 'section';

interface FadeInUpProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  distance?: number;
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
 * and feature cards. Relies on root <MotionConfig reducedMotion="user"> to honor
 * prefers-reduced-motion automatically.
 */
export const FadeInUp: React.FC<FadeInUpProps> = ({
  children,
  className,
  delay = 0,
  duration = 0.48,
  distance = 20,
  as = 'div',
  id,
}) => {
  const Component = MOTION_ELEMENTS[as];
  const transition: Transition = {
    duration,
    delay,
    ease: FADE_IN_UP_EASE,
  };

  return (
    <Component
      id={id}
      className={className}
      initial={{ opacity: 0, y: distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={FADE_IN_UP_VIEWPORT}
      transition={transition}
    >
      {children}
    </Component>
  );
};
