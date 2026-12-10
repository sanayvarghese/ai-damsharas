"use client";

import { forwardRef } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { spring } from "@/lib/motion";

type Variant = "primary" | "violet" | "ghost";
type Size = "sm" | "big";

export interface ButtonProps extends HTMLMotionProps<"button"> {
  variant?: Variant;
  size?: Size;
  block?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    { variant = "primary", size, block, className = "", children, ...rest },
    ref,
  ) {
    const cls = [
      "btn",
      variant !== "primary" ? variant : "",
      size ?? "",
      block ? "block" : "",
      className,
    ]
      .filter(Boolean)
      .join(" ");

    return (
      <motion.button
        ref={ref}
        className={cls}
        whileHover={{ y: -2 }}
        whileTap={{ y: 1, scale: 0.99 }}
        transition={spring}
        {...rest}
      >
        {children}
      </motion.button>
    );
  },
);
