"use client";

import { useState } from "react";
import { useGame } from "@/lib/store";
import { mentionsFullTitle, mentionsTitleWord } from "@/lib/util";
import { Button } from "../Button";
import { PencilIcon, SparkIcon } from "../Icons";

export default function PromptStage() {
  const room = useGame((s) => s.room);
  const me = useGame((s) => s.me);
  const secretMovie = useGame((s) => s.secretMovie);
  const teamData = useGame((s) => s.teamData);
  const submitPrompt = useGame((s) => s.submitPrompt);
  const [prompt, setPrompt] = useState("");

  if (!room) return null;

  const creator = me.team === room.creatorTeam;

  if (!creator) {
    return (
      <div className="panel stage-panel waiting">
        <div className="wait-icon">
          <PencilIcon width={52} height={52} />
        </div>
        <h2>
          <span className={room.creatorTeam === 1 ? "t1-text" : "t2-text"}>
            {room.teams[room.creatorTeam].name}
          </span>{" "}
          is writing a prompt…
        </h2>
        <p className="muted">The AI will draw whatever they describe.</p>
        <div className="dots">
          <span />
          <span />
          <span />
        </div>
      </div>
    );
  }

  const movie = secretMovie || teamData?.movie || "";
  const full = !!movie && mentionsFullTitle(prompt, movie);
  const word = !!movie && !full && mentionsTitleWord(prompt, movie);

  function submit(e: React.FormEvent) {
    e.preventDefault();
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
        Describe the setting, characters, and key scene. Don&apos;t name the
        movie.
      </p>
      <form data-form="prompt" onSubmit={submit}>
        <textarea
          className="textarea"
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
          {full && (
            <span className="warn-text">That&apos;s the movie name — remove it.</span>
          )}
          {word && (
            <span className="warn-text">
              That word gives it away. Try describing the scene instead.
            </span>
          )}
        </div>
        <Button type="submit">
          <SparkIcon width={16} height={16} />
          Generate the image
        </Button>
      </form>
    </div>
  );
}
