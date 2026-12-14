"use client";

import { useEffect, useState } from "react";
import { motion, type Variants } from "framer-motion";
import { useGame } from "@/lib/store";
import { EASE } from "@/lib/motion";
import { pingRealtime } from "@/lib/wsnet";
import { sleep } from "@/lib/util";
import { Button } from "./Button";
import Brand from "./Brand";
import {
  ClapperIcon,
  LoaderIcon,
  PencilIcon,
  TrophyIcon,
  TicketIcon,
  ProjectorIcon,
} from "./Icons";

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } },
};

const STEPS = [
  { n: 1, Icon: ClapperIcon, t: "Hide a movie", s: "One team picks a secret movie." },
  { n: 2, Icon: PencilIcon, t: "Write a prompt", s: "One player from the other team describes it." },
  { n: 3, Icon: ProjectorIcon, t: "AI draws it", s: "The image is generated live." },
  { n: 4, Icon: TrophyIcon, t: "Guess it", s: "Their teammates name the movie." },
];

type RelayState = "checking" | "waking" | "ready" | "offline";

const RELAY_LABELS: Record<RelayState, string> = {
  checking: "Checking server",
  waking: "Waking server",
  ready: "Server ready",
  offline: "Fallback mode",
};

export default function HomeScreen() {
  const setView = useGame((s) => s.setView);
  const setPrefillCode = useGame((s) => s.setPrefillCode);
  const prefillCode = useGame((s) => s.prefillCode);
  const showToast = useGame((s) => s.showToast);
  const [code, setCode] = useState(prefillCode || "");
  const [relayState, setRelayState] = useState<RelayState>("checking");

  useEffect(() => {
    const ac = new AbortController();

    async function checkAndWake() {
      setRelayState("checking");
      const alive = await pingRealtime(3000, ac.signal);
      if (ac.signal.aborted) return;
      if (alive) {
        setRelayState("ready");
        return;
      }

      setRelayState("waking");
      const deadline = Date.now() + 60000;
      while (!ac.signal.aborted && Date.now() < deadline) {
        const ok = await pingRealtime(15000, ac.signal);
        if (ac.signal.aborted) return;
        if (ok) {
          setRelayState("ready");
          return;
        }
        await sleep(1500);
      }

      if (!ac.signal.aborted) {
        setRelayState("offline");
      }
    }

    checkAndWake();
    return () => ac.abort();
  }, []);

  function quickJoin(e: React.FormEvent) {
    e.preventDefault();
    const clean = code
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 5);
    if (clean.length < 4) {
      showToast("Enter the room code.");
      return;
    }
    setPrefillCode(clean);
    setView("join");
  }

  return (
    <motion.section
      className="home"
      variants={container}
      initial="hidden"
      animate="show"
    >
      <div className={`relay-pill ${relayState}`} role="status" aria-live="polite">
        {relayState === "checking" || relayState === "waking" ? (
          <LoaderIcon size={14} className="relay-spin" />
        ) : (
          <span className="relay-dot" aria-hidden="true" />
        )}
        <span>{RELAY_LABELS[relayState]}</span>
      </div>

      <motion.header className="hero" variants={item}>
        <Brand />
        <motion.p
          className="tagline"
          variants={item}
        >
          Describe it. Generate it. Guess it.
        </motion.p>
      </motion.header>

      <motion.div className="home-actions" variants={container}>
        <motion.div className="panel action-card" variants={item}>
          <div className="action-icon">
            <ProjectorIcon width={26} height={26} />
          </div>
          <h2>Open the lot</h2>
          <p>Host tonight&apos;s feature on this device. You get a code and a QR to share.</p>
          <Button data-act="go-create" onClick={() => setView("create")}>
            Start a room
          </Button>
        </motion.div>

        <motion.div className="panel action-card join" variants={item}>
          <div className="action-icon">
            <TicketIcon width={26} height={26} />
          </div>
          <h2>Park here</h2>
          <p>Got a code from the host? Roll in and pick a team.</p>
          <form className="join-form" data-form="quick-join" onSubmit={quickJoin}>
            <input
              className="input code-input"
              value={code}
              onChange={(e) =>
                setCode(
                  e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, "")
                    .slice(0, 5),
                )
              }
              placeholder="CODE"
              maxLength={5}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-label="Room code"
            />
            <Button variant="violet" type="submit">
              Join
            </Button>
          </form>
        </motion.div>
      </motion.div>

      <motion.div className="panel how" variants={item}>
        <h2>How to play</h2>
        <ol className="steps">
          {STEPS.map((step) => (
            <li key={step.n}>
              <span className="frame-holes" aria-hidden="true">
                {Array.from({ length: 4 }, (_, i) => (
                  <span key={i} />
                ))}
              </span>
              <span className="step-num">{step.n}</span>
              <step.Icon className="step-icon" />
              <strong>{step.t}</strong>
              <small>{step.s}</small>
            </li>
          ))}
        </ol>
      </motion.div>

      <motion.footer className="foot" variants={item}>
        No downloads · No accounts · Just play
      </motion.footer>
    </motion.section>
  );
}
