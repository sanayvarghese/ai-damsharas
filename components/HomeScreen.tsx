"use client";

import { useState } from "react";
import { motion, type Variants } from "framer-motion";
import { useGame } from "@/lib/store";
import { EASE } from "@/lib/motion";
import { Button } from "./Button";
import Brand from "./Brand";
import {
  ClapperIcon,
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
  { n: 2, Icon: PencilIcon, t: "Write a prompt", s: "Describe it without naming it." },
  { n: 3, Icon: ProjectorIcon, t: "AI draws it", s: "The image is generated live." },
  { n: 4, Icon: TrophyIcon, t: "Guess it", s: "The other team names the movie." },
];

export default function HomeScreen() {
  const setView = useGame((s) => s.setView);
  const setPrefillCode = useGame((s) => s.setPrefillCode);
  const prefillCode = useGame((s) => s.prefillCode);
  const showToast = useGame((s) => s.showToast);
  const [code, setCode] = useState(prefillCode || "");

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
