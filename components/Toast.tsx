"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useGame } from "@/lib/store";

export default function Toast() {
  const toast = useGame((s) => s.toast);

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          className="toast"
          initial={{ opacity: 0, y: 20, x: "-50%" }}
          animate={{ opacity: 1, y: 0, x: "-50%" }}
          exit={{ opacity: 0, y: 12, x: "-50%" }}
          transition={{ duration: 0.22 }}
          role="status"
          aria-live="polite"
        >
          {toast.msg}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
