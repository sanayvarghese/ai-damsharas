"use client";

import { motion } from "framer-motion";
import { useGame } from "@/lib/store";
import { useNow } from "@/lib/useNow";
import { Button } from "./Button";

export default function TakeoverBanner() {
  const isHost = useGame((s) => s.isHost);
  const lastHostSeen = useGame((s) => s.lastHostSeen);
  const takeover = useGame((s) => s.takeover);
  const now = useNow(1000);

  if (isHost || !lastHostSeen || now - lastHostSeen < 15000) return null;

  return (
    <motion.div
      className="host-bar"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <span className="micro">Host offline</span>
      <Button variant="ghost" size="sm" onClick={takeover}>
        Take over as host
      </Button>
    </motion.div>
  );
}
