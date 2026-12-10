import type { Transition, Variants } from "framer-motion";

/** The lot's shared ease: quick out, long settle. */
export const EASE: [number, number, number, number] = [0.22, 0.9, 0.28, 1];

export const spring: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 30,
};

export const softSpring: Transition = {
  type: "spring",
  stiffness: 180,
  damping: 20,
};

/** A car rolling into its space: fast approach, small overshoot. */
export const rollIn: Transition = {
  type: "spring",
  stiffness: 150,
  damping: 16,
};

/** Shared screen entrance for routes and stages. */
export const screenVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, ease: EASE },
  },
  exit: { opacity: 0, y: -12, transition: { duration: 0.24, ease: EASE } },
};

export const stagger = (children: number, delay = 0.05): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: delay } },
});
