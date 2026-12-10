"use client";

import { motion } from "framer-motion";
import { useGame } from "@/lib/store";
import { useNow } from "@/lib/useNow";
import { fmtTime } from "@/lib/util";

export default function GameBar() {
  const room = useGame((s) => s.room);
  const netStatus = useGame((s) => s.netStatus);
  const clockOffset = useGame((s) => s.clockOffset);
  const now = useNow(250);

  if (!room) return null;

  const left = room.timerEnd
    ? Math.max(0, room.timerEnd - (now + clockOffset))
    : 0;
  const warn = !!room.timerEnd && left > 0 && left < 10000;
  const timerText = room.timerEnd
    ? fmtTime(left)
    : room.phase === "guess"
      ? fmtTime(room.settings.guessSeconds * 1000)
      : "—";

  const connLabel =
    netStatus === "connected"
      ? "Live"
      : netStatus === "connecting"
        ? "Connecting"
        : netStatus === "reconnecting"
          ? "Reconnecting"
          : "Offline";
  const connClass =
    netStatus === "connected"
      ? ""
      : netStatus === "reconnecting"
        ? "warn"
        : "bad";

  return (
    <div className="game-bar">
      <span className="round-chip">
        Round <b>{room.round}</b> / {room.settings.rounds}
      </span>

      <div className="scoreboard">
        <span className="score t1">
          <span className="dot" />
          <span className="who">Popcorn</span>
          <motion.b
            key={room.scores[1]}
            initial={{ scale: 1.5 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
          >
            {room.scores[1]}
          </motion.b>
        </span>
        <span className="vs">·</span>
        <span className="score t2">
          <span className="dot" />
          <span className="who">Reel</span>
          <motion.b
            key={room.scores[2]}
            initial={{ scale: 1.5 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 18 }}
          >
            {room.scores[2]}
          </motion.b>
        </span>
      </div>

      <span className={`timer${warn ? " warn" : ""}`}>{timerText}</span>
      <span className={`conn ${connClass}`}>{connLabel}</span>
    </div>
  );
}
