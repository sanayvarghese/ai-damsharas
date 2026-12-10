"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useGame } from "@/lib/store";
import { EASE } from "@/lib/motion";
import { Button } from "./Button";
import { PopcornIcon, ReelIcon, BackIcon } from "./Icons";

export default function JoinScreen() {
  const me = useGame((s) => s.me);
  const prefillCode = useGame((s) => s.prefillCode);
  const joinTeam = useGame((s) => s.joinTeam);
  const setJoinTeam = useGame((s) => s.setJoinTeam);
  const joinRoom = useGame((s) => s.joinRoom);
  const setView = useGame((s) => s.setView);
  const showToast = useGame((s) => s.showToast);
  const [code, setCode] = useState(prefillCode || "");
  const [name, setName] = useState(me.name || "");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const clean = code
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 5);
    if (clean.length < 4) {
      showToast("Enter the room code.");
      return;
    }
    joinRoom(clean, name, joinTeam);
  }

  return (
    <section className="narrow">
      <Button
        variant="ghost"
        size="sm"
        className="back"
        onClick={() => setView("home")}
      >
        <BackIcon width={16} height={16} />
        Back
      </Button>
      <motion.div
        className="panel form-panel"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: EASE }}
      >
        <h2>Park here</h2>
        <p className="muted">Enter the lot pass the host shared, then pick a side.</p>

        <form data-form="join" onSubmit={submit}>
          <label className="field">
            <span>Lot pass</span>
            <input
              className="input code-input"
              name="code"
              value={code}
              onChange={(e) =>
                setCode(
                  e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, "")
                    .slice(0, 5),
                )
              }
              placeholder="ABCDE"
              maxLength={5}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-label="Room code"
            />
          </label>

          <label className="field">
            <span>Your name</span>
            <input
              className="input"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 16))}
              placeholder="e.g. Meera"
              maxLength={16}
              autoComplete="nickname"
            />
          </label>

          <div className="field">
            <span>Pick your team</span>
            <div className="team-pick">
              <button
                type="button"
                className={`team-option t1${joinTeam === 1 ? " selected" : ""}`}
                data-team="1"
                onClick={() => setJoinTeam(1)}
              >
                <PopcornIcon className="opt-icon" />
                <strong>Team Popcorn</strong>
                <small>Team 1</small>
              </button>
              <button
                type="button"
                className={`team-option t2${joinTeam === 2 ? " selected" : ""}`}
                data-team="2"
                onClick={() => setJoinTeam(2)}
              >
                <ReelIcon className="opt-icon" />
                <strong>Team Reel</strong>
                <small>Team 2</small>
              </button>
            </div>
          </div>

          <Button variant="violet" block type="submit" data-act="join-room">
            Roll in
          </Button>
        </form>
      </motion.div>
    </section>
  );
}
