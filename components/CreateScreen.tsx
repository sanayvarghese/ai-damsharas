"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useGame } from "@/lib/store";
import { EASE } from "@/lib/motion";
import { Button } from "./Button";
import { MicIcon, PopcornIcon, ReelIcon, BackIcon } from "./Icons";
import type { Team } from "@/lib/types";

const ROLES: {
  key: "host" | Team;
  Icon: typeof MicIcon;
  title: string;
  sub: string;
}[] = [
  { key: "host", Icon: MicIcon, title: "Host only", sub: "Run the room, don't play" },
  { key: 1, Icon: PopcornIcon, title: "Team Popcorn", sub: "Play on team 1" },
  { key: 2, Icon: ReelIcon, title: "Team Reel", sub: "Play on team 2" },
];

export default function CreateScreen() {
  const me = useGame((s) => s.me);
  const createRole = useGame((s) => s.createRole);
  const setCreateRole = useGame((s) => s.setCreateRole);
  const createRoom = useGame((s) => s.createRoom);
  const setView = useGame((s) => s.setView);
  const [name, setName] = useState(me.name || "");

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
        <h2>Start a room</h2>
        <p className="muted">Set up tonight&apos;s match. Play or run the projector.</p>

        <label className="field">
          <span>Your name</span>
          <input
            className="input"
            name="name"
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 16))}
            placeholder="e.g. Aarav"
            maxLength={16}
            autoComplete="nickname"
          />
        </label>

        <div className="field">
          <span>You are</span>
          <div className="role-pick">
            {ROLES.map((r) => (
              <button
                key={String(r.key)}
                type="button"
                className={`role-option${createRole === r.key ? " selected" : ""}`}
                data-role={String(r.key)}
                onClick={() => setCreateRole(r.key)}
              >
                <r.Icon className="opt-icon" />
                <strong>{r.title}</strong>
                <small>{r.sub}</small>
              </button>
            ))}
          </div>
        </div>

        <Button block data-act="create-room" onClick={() => createRoom(name)}>
          Open the lot
        </Button>
      </motion.div>
    </section>
  );
}
