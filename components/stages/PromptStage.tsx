"use client";

import { useState } from "react";
import { useGame } from "@/lib/store";
import {
  analyzePromptCraft,
  findBlockedMovieWord,
  MIN_PROMPT_WORDS,
} from "@/lib/util";
import { Button } from "../Button";
import { CheckIcon, LockIcon, PencilIcon, SparkIcon } from "../Icons";

export default function PromptStage() {
  const room = useGame((s) => s.room);
  const me = useGame((s) => s.me);
  const secretMovie = useGame((s) => s.secretMovie);
  const teamData = useGame((s) => s.teamData);
  const submitPrompt = useGame((s) => s.submitPrompt);
  const [prompt, setPrompt] = useState("");

  if (!room) return null;

  const isPrompter =
    me.team === room.guesserTeam &&
    (!room.prompterId || me.id === room.prompterId);
  const prompterName =
    room.teams[room.guesserTeam].members.find((m) => m.id === room.prompterId)
      ?.name || room.teams[room.guesserTeam].name;

  if (!isPrompter) {
    return (
      <div className="panel stage-panel waiting">
        <div className="wait-icon">
          <PencilIcon width={52} height={52} />
        </div>
        <h2>
          <span className={room.guesserTeam === 1 ? "t1-text" : "t2-text"}>
            {prompterName}
          </span>{" "}
          is writing the prompt…
        </h2>
        <p className="muted">
          {me.team === room.guesserTeam
            ? "Your teammate is describing the movie for you to guess."
            : "The AI will draw whatever they describe."}
        </p>
        <div className="dots">
          <span />
          <span />
          <span />
        </div>
      </div>
    );
  }

  const movie = secretMovie || teamData?.movie || "";
  const blocked = movie ? findBlockedMovieWord(prompt, movie) : null;
  const craft = analyzePromptCraft(prompt);
  const wordsLeft = Math.max(0, MIN_PROMPT_WORDS - craft.words);
  const canSubmit = craft.words >= MIN_PROMPT_WORDS && !blocked;

  const rankClass =
    craft.rank === "Director's Cut"
      ? "max"
      : craft.rank === "Detailed"
        ? "good"
        : craft.rank === "Basic"
          ? "ok"
          : "low";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    submitPrompt(prompt);
  }

  return (
    <div className="panel stage-panel">
      <h2>Write the prompt</h2>
      <div className="secret-movie">
        <span className="micro">Your secret movie</span>
        <strong>{movie}</strong>
      </div>
      <p className="muted">
        Describe the scene, characters, and mood in at least {MIN_PROMPT_WORDS}{" "}
        words without naming the movie.
      </p>
      <form data-form="prompt" onSubmit={submit}>
        <div className="prompt-hud">
          <div className="prompt-hud-top">
            <span className={`prompt-rank ${rankClass}`}>{craft.rank}</span>
            <span className="prompt-words">
              {craft.words} / {MIN_PROMPT_WORDS} min words
            </span>
          </div>
          <div className="prompt-meter" aria-hidden="true">
            <div
              className={`prompt-meter-fill ${rankClass}`}
              style={{ width: `${craft.score}%` }}
            />
          </div>
          <div className="craft-pills">
            <span className={`craft-pill${craft.words >= MIN_PROMPT_WORDS ? " on" : ""}`}>
              <CheckIcon width={12} height={12} />
              {MIN_PROMPT_WORDS}+ words
            </span>
            <span className={`craft-pill${craft.hasRichWords ? " on" : ""}`}>
              <CheckIcon width={12} height={12} />
              Rich detail
            </span>
            <span className={`craft-pill${craft.hasFraming ? " on" : ""}`}>
              <CheckIcon width={12} height={12} />
              Action / Framing
            </span>
            <span className={`craft-pill${craft.hasLayers ? " on" : ""}`}>
              <CheckIcon width={12} height={12} />
              Layered
            </span>
          </div>
        </div>

        <textarea
          className={`textarea${blocked ? " invalid" : ""}`}
          name="prompt"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value.slice(0, 500))}
          rows={5}
          maxLength={500}
          placeholder="A thief in a sharp suit stands in a city that folds over itself…"
          aria-label="Image prompt"
        />
        <div className="prompt-meta">
          <span>{prompt.length} / 500</span>
          {blocked ? (
            <span className="warn-text inline-warn">
              <LockIcon width={13} height={13} />
              Remove &ldquo;{blocked}&rdquo; — don&apos;t name the movie.
            </span>
          ) : wordsLeft > 0 ? (
            <span>
              Add {wordsLeft} more {wordsLeft === 1 ? "word" : "words"} to unlock
            </span>
          ) : (
            <span className="ready-text">Ready to generate</span>
          )}
        </div>
        <Button type="submit" disabled={!canSubmit}>
          <SparkIcon width={16} height={16} />
          Generate the image
        </Button>
      </form>
    </div>
  );
}
