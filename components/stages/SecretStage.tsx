"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useGame } from "@/lib/store";
import { MOVIES } from "@/lib/movies";
import { Button } from "../Button";
import { EyeIcon, DiceIcon, LockIcon } from "../Icons";

export default function SecretStage() {
  const room = useGame((s) => s.room);
  const me = useGame((s) => s.me);
  const dispatch = useGame((s) => s.dispatch);
  const showToast = useGame((s) => s.showToast);
  const [movie, setMovie] = useState("");

  if (!room) return null;

  const creator = me.team === room.creatorTeam;

  if (!creator) {
    return (
      <div className="panel stage-panel waiting">
        <div className="wait-icon">
          <EyeIcon width={52} height={52} />
        </div>
        <h2>
          <span className={room.creatorTeam === 1 ? "t1-text" : "t2-text"}>
            {room.teams[room.creatorTeam].name}
          </span>{" "}
          is picking a movie…
        </h2>
        <p className="muted">Look away. No peeking.</p>
        <div className="dots">
          <span />
          <span />
          <span />
        </div>
      </div>
    );
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!movie.trim()) {
      showToast("Type a movie name.");
      return;
    }
    dispatch({ type: "movie", movie: movie.trim() });
  }

  return (
    <motion.div
      className="panel stage-panel"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <h2>Pick a secret movie</h2>
      <p className="muted">
        Only <b>{room.teams[room.creatorTeam].name}</b> and{" "}
        <b>{room.teams[room.guesserTeam].name}</b>&apos;s prompt writer see
        this.
      </p>
      <form data-form="movie" onSubmit={submit}>
        <input
          className="input big-input"
          name="movie"
          value={movie}
          onChange={(e) => setMovie(e.target.value.slice(0, 60))}
          placeholder="Type a movie name…"
          maxLength={60}
          autoComplete="off"
          spellCheck={false}
          aria-label="Secret movie"
        />
        <div className="row" style={{ marginTop: 14 }}>
          <Button
            type="button"
            variant="ghost"
            data-act="surprise"
            onClick={() =>
              setMovie(MOVIES[Math.floor(Math.random() * MOVIES.length)])
            }
          >
            <DiceIcon width={16} height={16} />
            Surprise me
          </Button>
          <Button type="submit">
            <LockIcon width={16} height={16} />
            Lock it in
          </Button>
        </div>
      </form>
    </motion.div>
  );
}
