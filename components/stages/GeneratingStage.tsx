"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useGame } from "@/lib/store";

/** The countdown leader loops 3 · 2 · 1 while the projector runs. */
function LeaderNumber() {
  const [n, setN] = useState(3);

  useEffect(() => {
    const id = setInterval(() => setN((v) => (v <= 1 ? 3 : v - 1)), 1100);
    return () => clearInterval(id);
  }, []);

  return <span className="leader-num">{n}</span>;
}

function LeaderCircle() {
  return (
    <div className="leader" aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(253,243,220,0.35)" strokeWidth="3" />
        <circle cx="50" cy="50" r="46" fill="none" stroke="#f5a83c" strokeWidth="3" strokeDasharray="217 72" strokeLinecap="round" />
        <line x1="50" y1="4" x2="50" y2="20" stroke="rgba(253,243,220,0.5)" strokeWidth="2" />
        <line x1="50" y1="80" x2="50" y2="96" stroke="rgba(253,243,220,0.5)" strokeWidth="2" />
        <line x1="4" y1="50" x2="20" y2="50" stroke="rgba(253,243,220,0.5)" strokeWidth="2" />
        <line x1="80" y1="50" x2="96" y2="50" stroke="rgba(253,243,220,0.5)" strokeWidth="2" />
      </svg>
      <LeaderNumber />
    </div>
  );
}

export default function GeneratingStage() {
  const genStatus = useGame((s) => s.genStatus);
  const st = genStatus || {};

  let status = "The projector is warming up.";
  if (st.reason === "limit") {
    status = `The projector is cooling down — retrying in ${st.retryIn || 45}s.`;
  } else if (st.reason === "busy") {
    status = `The studio is busy — retrying in ${st.retryIn || 10}s.`;
  } else if (st.reason === "network") {
    status = "The connection blinked — retrying…";
  } else if (st.reason === "error") {
    status = "A hiccup — retrying…";
  } else if (st.done) {
    status = "Almost there…";
  }

  const pct = st.done ? 96 : Math.min(90, 12 + (st.attempt || 1) * 9);

  return (
    <div className="panel stage-panel generating">
      <div className="beam" aria-hidden="true" />
      <LeaderCircle />
      <h2>Rolling the feature…</h2>
      <p className="muted">{status}</p>
      <div className="progress">
        <motion.div
          className="bar"
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>
      <p className="tiny">
        This usually takes 5–20 seconds. On a busy network it can take a little
        longer.
      </p>
    </div>
  );
}
