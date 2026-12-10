"use client";

import { motion } from "framer-motion";
import { useGame } from "@/lib/store";
import { softSpring } from "@/lib/motion";
import { Button } from "./Button";
import { TrophyIcon } from "./Icons";

export default function OverScreen() {
  const room = useGame((s) => s.room);
  const isHost = useGame((s) => s.isHost);
  const dispatch = useGame((s) => s.dispatch);
  const leaveRoom = useGame((s) => s.leaveRoom);

  if (!room) return null;

  const a = room.scores[1];
  const b = room.scores[2];
  const title = a === b ? "Dead heat" : `${room.teams[a > b ? 1 : 2].name} takes the night`;

  return (
    <section className="narrow">
      <motion.div
        className="panel over-panel"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={softSpring}
      >
        <motion.div
          className="trophy"
          initial={{ scale: 0.4, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 14 }}
        >
          <TrophyIcon width={72} height={72} />
        </motion.div>
        <h2>{title}</h2>
        <div className="final-score">
          <span className="a">{a}</span>{" "}
          <span className="dash">—</span>{" "}
          <span className="b">{b}</span>
        </div>
        <p className="muted">
          {room.teams[1].name} vs {room.teams[2].name}
        </p>
        <div className="row center">
          {isHost && (
            <Button data-act="play-again" onClick={() => dispatch({ type: "playAgain" })}>
              Play again
            </Button>
          )}
          <Button variant="ghost" data-act="leave" onClick={() => leaveRoom()}>
            Leave the lot
          </Button>
        </div>
      </motion.div>
    </section>
  );
}
