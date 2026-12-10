"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useGame } from "@/lib/store";
import { EASE } from "@/lib/motion";
import SecretStage from "./stages/SecretStage";
import PromptStage from "./stages/PromptStage";
import GeneratingStage from "./stages/GeneratingStage";
import GuessStage from "./stages/GuessStage";
import RevealStage from "./stages/RevealStage";

export default function Stage() {
  const room = useGame((s) => s.room);
  if (!room) return null;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={room.phase}
        className="stage"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        transition={{ duration: 0.28, ease: EASE }}
      >
        {room.phase === "secret" && <SecretStage />}
        {room.phase === "prompt" && <PromptStage />}
        {room.phase === "generating" && <GeneratingStage />}
        {room.phase === "guess" && <GuessStage />}
        {room.phase === "reveal" && <RevealStage />}
      </motion.div>
    </AnimatePresence>
  );
}
