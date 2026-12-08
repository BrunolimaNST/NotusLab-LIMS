import { Variants } from 'framer-motion';

const APPLE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Variantes de Transição de Página (Apple HIG)
 * Entrada contida com Fade-In e deslocamento discreto (8px -> 0px)
 */
export const pageVariants: Variants = {
  initial: {
    opacity: 0,
    y: 8,
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.28,
      ease: APPLE_EASE,
    },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: {
      duration: 0.16,
      ease: 'easeIn',
    },
  },
};

/**
 * Orquestrador de Cascata (Staggered Children)
 */
export const staggerContainer = (staggerChildren = 0.035, delayChildren = 0.01): Variants => ({
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren,
      delayChildren,
    },
  },
});

/**
 * Item individual de cascata
 */
export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.26,
      ease: APPLE_EASE,
    },
  },
};

/**
 * Transição contida para Modais (sem rebote excessivo)
 */
export const modalSpringVariants: Variants = {
  initial: {
    opacity: 0,
    scale: 0.97,
    y: 8,
  },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: 0.28,
      ease: APPLE_EASE,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    y: 4,
    transition: {
      duration: 0.16,
      ease: 'easeOut',
    },
  },
};

/**
 * Transição responsiva para Banners Críticos / Alertas de Pânico
 */
export const bannerSpringVariants: Variants = {
  initial: {
    opacity: 0,
    scale: 0.98,
    y: -8,
  },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: 0.3,
      ease: APPLE_EASE,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    y: -6,
    transition: {
      duration: 0.16,
      ease: 'easeOut',
    },
  },
};

/**
 * Backdrop escurecido com blur suave
 */
export const backdropVariants: Variants = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: { duration: 0.22, ease: 'easeOut' },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.16, ease: 'easeIn' },
  },
};
