"use client";

import { motion } from "framer-motion";
import { useGame } from "@/lib/store";
import { softSpring } from "@/lib/motion";
import { Button } from "../Button";
import { ArrowIcon } from "../Icons";
import FilmFrame from "../FilmFrame";

export default function RevealStage() {
  const room = useGame((s) => s.room);
  const dispatch = useGame((s) => s.dispatch);

  if (!room || !room.reveal) return null;

  const r = room.reveal;
  const correct = r.correct;
  const guesses = room.guesses || [];

  return (
    <motion.div
      className="panel reveal-panel"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={softSpring}
    >
      <motion.div
        className={`reveal-badge ${correct ? "correct" : "wrong"}`}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 400, damping: 18 }}
      >
        {correct
          ? "Nailed it"
          : r.timeout
            ? "Time up"
            : guesses.length >= 3
              ? "Out of guesses"
              : "Not quite"}
      </motion.div>

      <h2>The feature was</h2>
      <span className="movie-title">{r.movie || "—"}</span>

      <div className="stage-grid">
        <FilmFrame src={room.imageUrl} />
        <div className="reveal-side">
          <div className="reveal-row">
            <span className="micro">Their guesses</span>
            <strong>
              {guesses.length ? guesses.join(" · ") : "No guess"}
            </strong>
          </div>
          <div className="reveal-row">
            <span className="micro">The prompt</span>
            <p>{r.prompt || "—"}</p>
          </div>
          <motion.div
            className={`score-pop ${correct ? "" : "zero"}`}
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 400,
              damping: 18,
              delay: 0.15,
            }}
          >
            {correct
              ? `+1 ${room.teams[r.guesserTeam].name}`
              : "No points this turn"}
          </motion.div>
        </div>
      </div>

      <div className="row center" style={{ marginTop: 16 }}>
        <Button data-act="next" onClick={() => dispatch({ type: "next" })}>
          Next turn
          <ArrowIcon width={16} height={16} />
        </Button>
      </div>
    </motion.div>
  );
}
