"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useGame } from "@/lib/store";
import { EASE } from "@/lib/motion";
import HomeScreen from "./HomeScreen";
import CreateScreen from "./CreateScreen";
import JoinScreen from "./JoinScreen";
import JoiningScreen from "./JoiningScreen";
import LobbyScreen from "./LobbyScreen";
import GameScreen from "./GameScreen";
import OverScreen from "./OverScreen";

export default function ScreenRouter() {
  const room = useGame((s) => s.room);
  const view = useGame((s) => s.view);

  let key: string;
  let screen: React.ReactNode;

  if (!room) {
    key = view;
    screen =
      view === "create" ? (
        <CreateScreen />
      ) : view === "join" ? (
        <JoinScreen />
      ) : view === "joining" ? (
        <JoiningScreen />
      ) : (
        <HomeScreen />
      );
  } else if (room.phase === "lobby") {
    key = "lobby";
    screen = <LobbyScreen />;
  } else if (room.phase === "over") {
    key = "over";
    screen = <OverScreen />;
  } else {
    key = `game:${room.phase}`;
    screen = <GameScreen />;
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={key}
        className="screen"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.3, ease: EASE }}
      >
        {screen}
      </motion.div>
    </AnimatePresence>
  );
}
