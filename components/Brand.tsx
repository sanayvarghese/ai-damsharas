"use client";

import { motion } from "framer-motion";

export default function Brand() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 26, rotate: -4, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 110, damping: 15 }}
    >
      <motion.div
        className="marquee-sign"
        animate={{ rotate: [-1.6, -0.7, -1.6] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      >
        <div className="marquee-bulbs" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <span className="bulb" key={i} />
          ))}
        </div>
        <div className="brand">
          <svg className="logo-mark" viewBox="0 0 64 64" aria-hidden="true">
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="#fdf3dc"
              stroke="#0d0a1e"
              strokeWidth="4"
            />
            <circle cx="32" cy="32" r="5" fill="#f5a83c" stroke="#0d0a1e" strokeWidth="3" />
            <circle cx="32" cy="15" r="4.5" fill="#0d0a1e" />
            <circle cx="32" cy="49" r="4.5" fill="#0d0a1e" />
            <circle cx="15" cy="32" r="4.5" fill="#0d0a1e" />
            <circle cx="49" cy="32" r="4.5" fill="#0d0a1e" />
            <circle cx="20" cy="20" r="3.5" fill="#0d0a1e" />
            <circle cx="44" cy="20" r="3.5" fill="#0d0a1e" />
            <circle cx="20" cy="44" r="3.5" fill="#0d0a1e" />
            <circle cx="44" cy="44" r="3.5" fill="#0d0a1e" />
          </svg>
          <h1 className="marquee-title">Prompt Pictures</h1>
          <span className="letter-board">Tonight&apos;s feature</span>
        </div>
        <div className="marquee-bulbs" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <span className="bulb" key={i} />
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
