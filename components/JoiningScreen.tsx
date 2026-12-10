"use client";

import { motion } from "framer-motion";
import { useGame } from "@/lib/store";
import { rollIn } from "@/lib/motion";
import { CarIcon } from "./Icons";

export default function JoiningScreen() {
  const pendingJoin = useGame((s) => s.pendingJoin);

  return (
    <section className="narrow">
      <motion.div
        className="panel stage-panel waiting"
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <motion.div
          initial={{ x: -160, y: 10, opacity: 0 }}
          animate={{ x: 0, y: 0, opacity: 1 }}
          transition={rollIn}
          aria-hidden="true"
        >
          <CarIcon
            width={84}
            height={50}
            style={{ color: "var(--t1-deep)" }}
          />
        </motion.div>
        <h2>Rolling into room {pendingJoin?.code ?? ""}…</h2>
        <p className="muted">Finding your parking space.</p>
        <div className="dots">
          <span />
          <span />
          <span />
        </div>
      </motion.div>
    </section>
  );
}
