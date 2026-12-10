"use client";

import { useGame } from "@/lib/store";
import GameBar from "./GameBar";
import Stage from "./Stage";
import TakeoverBanner from "./TakeoverBanner";
import { Button } from "./Button";

export default function GameScreen() {
  const room = useGame((s) => s.room);
  const isHost = useGame((s) => s.isHost);
  const hostNext = useGame((s) => s.hostNext);
  const hostSkip = useGame((s) => s.hostSkip);
  const dispatch = useGame((s) => s.dispatch);
  const leaveRoom = useGame((s) => s.leaveRoom);

  if (!room) return null;

  return (
    <section className="game">
      <GameBar />
      <Stage />

      {isHost && (
        <div className="host-bar">
          <Button variant="ghost" size="sm" data-act="host-next" onClick={hostNext}>
            Next turn
          </Button>
          <Button variant="ghost" size="sm" data-act="host-skip" onClick={hostSkip}>
            Skip turn
          </Button>
          <Button
            variant="ghost"
            size="sm"
            data-act="host-end"
            onClick={() => dispatch({ type: "end" })}
          >
            End game
          </Button>
        </div>
      )}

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
    </section>
  );
}
