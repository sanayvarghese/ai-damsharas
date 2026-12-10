"use client";

import { useEffect } from "react";
import { useGame } from "@/lib/store";
import Decor from "./Decor";
import ScreenRouter from "./ScreenRouter";
import Toast from "./Toast";
import QrModal from "./QrModal";

/**
 * Day covers the walk-up screens (home, forms, lobby). Night falls once a
 * round is playing or the final score is up: the screen is the only light.
 */
export default function GameProvider() {
  const init = useGame((s) => s.init);
  const room = useGame((s) => s.room);

  useEffect(() => {
    init();
  }, [init]);

  const night = !!room && room.phase !== "lobby";

  return (
    <div className={`root${night ? " night" : ""}`}>
      <div className="sky" aria-hidden="true" />
      <Decor />
      <main className="shell">
        <ScreenRouter />
      </main>
      <Toast />
      <QrModal />
    </div>
  );
}
