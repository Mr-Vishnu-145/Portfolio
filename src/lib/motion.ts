import type { Transition, Variants, ViewportOptions } from "framer-motion";

/**
 * Unified Cinematic Motion Tokens
 * Single source of truth for durations, easing curves, springs, and viewport rules.
 */
export const EASE_CINEMATIC: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EASE_EXIT: [number, number, number, number] = [0.4, 0, 1, 1];

export const DURATION = {
  fast: 0.18,
  base: 0.35,
  reveal: 0.55,
  hero: 0.7,
} as const;

export const SPRING_SUBTLE: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 26,
  mass: 0.9,
};

/**
 * Always use `amount: "some"` so tall sections on mobile never stay invisible.
 */
export const VIEWPORT_ONCE: ViewportOptions = {
  once: true,
  amount: "some",
};

export const pageTransitionVariants: Variants = {
  initial: { opacity: 0, y: 10 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.base, ease: EASE_CINEMATIC },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: DURATION.fast, ease: EASE_EXIT },
  },
};

export const revealUpVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.reveal, ease: EASE_CINEMATIC },
  },
};

export const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.04,
    },
  },
};

export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.48, ease: EASE_CINEMATIC },
  },
};
