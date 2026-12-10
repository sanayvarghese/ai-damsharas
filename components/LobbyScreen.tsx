"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useGame } from "@/lib/store";
import { rollIn } from "@/lib/motion";
import type { Team } from "@/lib/types";
import { Button } from "./Button";
import { CarIcon, CrossIcon } from "./Icons";
import CodeTicket from "./CodeTicket";
import TakeoverBanner from "./TakeoverBanner";

const MAX_TEAM = 5;

function CarSlot({ id, name }: { id: string; name: string }) {
  const isHost = useGame((s) => s.isHost);
  const dispatch = useGame((s) => s.dispatch);

  return (
    <motion.li
      layout
      initial={{ opacity: 0, x: -70 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 70, transition: { duration: 0.2 } }}
      transition={rollIn}
      className="car-slot"
    >
      <CarIcon className="car" aria-hidden="true" />
      <span className="plate">{name}</span>
      {isHost && (
        <button
          className="kick"
          data-act="kick"
          onClick={() => dispatch({ type: "kick", id })}
          aria-label={`Remove ${name}`}
        >
          <CrossIcon width={14} height={14} />
        </button>
      )}
    </motion.li>
  );
}

function TeamZone({ team }: { team: Team }) {
  const room = useGame((s) => s.room);
  if (!room) return null;
  const members = room.teams[team].members;
  const open = MAX_TEAM - members.length;

  return (
    <div className={`team-zone t${team}`}>
      <div className="zone-head">
        <h3 className={`t${team}-text`}>{room.teams[team].name}</h3>
        <span className="count">{members.length}/{MAX_TEAM} parked</span>
      </div>
      <ul className="slots">
        <AnimatePresence initial={false}>
          {members.map((m) => (
            <CarSlot key={m.id} id={m.id} name={m.name} />
          ))}
        </AnimatePresence>
      </ul>
      {open > 0 && (
        <div className="slot-empty" style={{ marginTop: 8 }}>
          <CarIcon className="car" aria-hidden="true" />
          {open === 1 ? "1 space open" : `${open} spaces open`}
        </div>
      )}
    </div>
  );
}

function Settings() {
  const room = useGame((s) => s.room);
  const isHost = useGame((s) => s.isHost);
  const dispatch = useGame((s) => s.dispatch);
  if (!room) return null;

  return (
    <div className="panel settings-panel">
      <div className="setting">
        <span>Rounds</span>
        <div className="seg" data-setting="rounds">
          {[2, 3, 4].map((n) => (
            <button
              key={n}
              data-val={n}
              className={room.settings.rounds === n ? "on" : ""}
              disabled={!isHost}
              onClick={() => dispatch({ type: "settings", patch: { rounds: n } })}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
      <div className="setting">
        <span>Guess time</span>
        <div className="seg" data-setting="guessSeconds">
          {[45, 60, 90].map((n) => (
            <button
              key={n}
              data-val={n}
              className={room.settings.guessSeconds === n ? "on" : ""}
              disabled={!isHost}
              onClick={() =>
                dispatch({ type: "settings", patch: { guessSeconds: n } })
              }
            >
              {n}s
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function LobbyScreen() {
  const room = useGame((s) => s.room);
  const isHost = useGame((s) => s.isHost);
  const dispatch = useGame((s) => s.dispatch);
  const copyCode = useGame((s) => s.copyCode);
  const openQr = useGame((s) => s.openQr);
  const leaveRoom = useGame((s) => s.leaveRoom);

  if (!room) return null;
  const bothTeams =
    room.teams[1].members.length > 0 && room.teams[2].members.length > 0;

  return (
    <motion.section
      className="lobby"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div className="panel room-panel">
        <div className="room-head">
          <div>
            <span className="micro">Lot pass</span>
            <CodeTicket code={room.code} />
          </div>
          <div className="room-actions">
            <Button variant="ghost" size="sm" data-act="copy-code" onClick={copyCode}>
              Copy code
            </Button>
            <Button variant="ghost" size="sm" data-act="show-qr" onClick={openQr}>
              Show QR
            </Button>
          </div>
        </div>
        <p className="muted">
          Share the pass or QR. When both teams are parked, the feature begins.
        </p>
      </div>

      <AnimatePresence>
        {bothTeams && (
          <motion.div
            className="ready-strip"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <strong>DOUBLE FEATURE READY — GATES OPEN</strong>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="lot">
        <TeamZone team={1} />
        <TeamZone team={2} />
      </div>

      <Settings />

      <div className="lobby-cta">
        {isHost ? (
          <>
            <Button
              size="big"
              data-act="start"
              onClick={() => dispatch({ type: "start" })}
            >
              Start the feature
            </Button>
            <p className="muted small">
              {bothTeams
                ? "Both teams are parked. Lights down."
                : "Starting with an empty team? The host can skip their turns."}
            </p>
          </>
        ) : (
          <p className="muted">Waiting for the host to start the feature…</p>
        )}
      </div>

      <TakeoverBanner />

      <div className="row center">
        <Button
          variant="ghost"
          size="sm"
          data-act="leave"
          onClick={() => leaveRoom()}
        >
          Leave the lot
        </Button>
      </div>
    </motion.section>
  );
}
