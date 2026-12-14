"use client";

import { useState } from "react";
import { useGame } from "@/lib/store";
import { useNow } from "@/lib/useNow";
import { fmtTime } from "@/lib/util";
import { Button } from "../Button";
import { TargetIcon } from "../Icons";
import FilmFrame from "../FilmFrame";

const MAX_GUESSES = 3;

function GuessHistory({ guesses }: { guesses: string[] }) {
  if (!guesses.length) return null;
  return (
    <div className="guess-history">
      {guesses.map((g, i) => (
        <span key={`${g}-${i}`} className="guess-chip">
          {g}
        </span>
      ))}
    </div>
  );
}

export default function GuessStage() {
  const room = useGame((s) => s.room);
  const me = useGame((s) => s.me);
  const secretPrompt = useGame((s) => s.secretPrompt);
  const dispatch = useGame((s) => s.dispatch);
  const clockOffset = useGame((s) => s.clockOffset);
  const now = useNow(250);
  const [guess, setGuess] = useState("");

  if (!room) return null;

  const left = room.timerEnd
    ? Math.max(0, room.timerEnd - (now + clockOffset))
    : 0;
  const warn = !!room.timerEnd && left > 0 && left < 10000;
  const timerText = room.timerEnd
    ? fmtTime(left)
    : fmtTime(room.settings.guessSeconds * 1000);
  const isGuesserTeam = me.team === room.guesserTeam;
  const isPrompter =
    isGuesserTeam &&
    room.teams[room.guesserTeam].members.length > 1 &&
    me.id === room.prompterId;
  const canGuess = isGuesserTeam && !isPrompter;
  const guesses = room.guesses || [];
  const triesLeft = Math.max(0, MAX_GUESSES - guesses.length);

  if (canGuess) {
    function submit(e: React.FormEvent) {
      e.preventDefault();
      const text = guess.trim();
      if (!text || triesLeft <= 0) return;
      dispatch({ type: "guess", text });
      setGuess("");
    }

    return (
      <div className="stage-grid">
        <FilmFrame
          src={room.imageUrl}
          onLoad={() => dispatch({ type: "imageLoaded" })}
        />
        <div className="panel guess-panel">
          <h2>What movie is this?</h2>
          <p className="muted">
            {triesLeft} {triesLeft === 1 ? "try" : "tries"} left. Spelling is
            forgiving.
          </p>
          <GuessHistory guesses={guesses} />
          <form data-form="guess" onSubmit={submit}>
            <input
              className="input big-input"
              name="guess"
              value={guess}
              onChange={(e) => setGuess(e.target.value.slice(0, 60))}
              placeholder={triesLeft > 0 ? "Movie name…" : "Out of guesses"}
              maxLength={60}
              autoComplete="off"
              spellCheck={false}
              disabled={triesLeft <= 0}
              aria-label="Your guess"
            />
            <Button
              type="submit"
              block
              disabled={triesLeft <= 0}
              style={{ marginTop: 10 }}
            >
              <TargetIcon width={16} height={16} />
              Guess it
            </Button>
          </form>
          <div className={`timer-big${warn ? " warn" : ""}`}>
            {timerText}
          </div>
          {!room.timerEnd && (
            <p className="tiny">The timer starts when the picture loads.</p>
          )}
        </div>
      </div>
    );
  }

  const showPrompt = isPrompter || me.team === room.creatorTeam;

  return (
    <div className="stage-grid">
      <FilmFrame src={room.imageUrl} />
      <div className="panel guess-panel">
        <h2>
          {isPrompter
            ? "Your team is guessing!"
            : "Waiting for their guess…"}
        </h2>
        <p className="muted">
          {triesLeft} {triesLeft === 1 ? "try" : "tries"} left for{" "}
          {isPrompter ? "your team" : "them"}.
        </p>
        <GuessHistory guesses={guesses} />
        {showPrompt && secretPrompt && (
          <div className="prompt-recap">
            <span className="micro">{isPrompter ? "Your prompt" : "Their prompt"}</span>
            <p>{secretPrompt}</p>
          </div>
        )}
        <div className={`timer-big${warn ? " warn" : ""}`}>
          {timerText}
        </div>
        {!room.timerEnd && (
          <p className="tiny">The timer starts when their picture loads.</p>
        )}
      </div>
    </div>
  );
}
