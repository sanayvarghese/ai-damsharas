export type Team = 1 | 2;
export type TeamOrHost = 0 | Team;
export type Phase =
  | "lobby"
  | "secret"
  | "prompt"
  | "generating"
  | "guess"
  | "reveal"
  | "over";
export type View = "home" | "create" | "join" | "joining";
export type NetStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "offline";

/** Shared surface for the WebSocket relay and the MQTT fallback. */
export interface Transport {
  status: NetStatus;
  on(evt: string, fn: (...args: unknown[]) => void): this;
  connect(code: string, team: 0 | 1 | 2): void | Promise<void>;
  setTeam(team: 0 | 1 | 2): void;
  publishState(state: RoomState): void | boolean;
  publishTeam(team: 1 | 2, data: unknown): void | boolean;
  sendAction(action: unknown): void | boolean;
  ping(data: unknown): void | boolean;
  clearRoom(): void;
  disconnect(): void;
}

export interface Member {
  id: string;
  name: string;
}

export interface TeamState {
  name: string;
  members: Member[];
}

export interface Settings {
  rounds: number;
  guessSeconds: number;
}

export interface Guess {
  text: string;
  correct: boolean;
  by: string;
  at: number;
  timeout?: boolean;
}

export interface Reveal {
  movie: string;
  prompt: string;
  guessText: string;
  correct: boolean;
  guesserTeam: Team;
  creatorTeam: Team;
  timeout: boolean;
  skipped?: boolean;
}

export interface RoomState {
  v: number;
  code: string;
  hostId: string;
  phase: Phase;
  round: number;
  turn: Team;
  creatorTeam: Team;
  guesserTeam: Team;
  prompterId: string;
  teams: Record<Team, TeamState>;
  scores: Record<Team, number>;
  imageUrl: string;
  imageSeed: number;
  timerEnd: number;
  now: number;
  guesses: string[];
  guess: Guess | null;
  reveal: Reveal | null;
  settings: Settings;
  createdAt: number;
  updatedAt: number;
}

export interface Me {
  id: string;
  name: string;
  team: TeamOrHost;
}

export interface GenStatus {
  attempt?: number;
  max?: number;
  retryIn?: number;
  reason?: "limit" | "busy" | "network" | "error";
  message?: string;
  done?: boolean;
}

export type Action =
  | { type: "join"; playerId: string; name: string; team: Team }
  | { type: "switchTeam"; playerId: string; team: Team }
  | { type: "leave"; playerId: string }
  | { type: "kick"; playerId: string; id: string }
  | { type: "settings"; playerId: string; patch: Partial<Settings> }
  | { type: "start"; playerId: string }
  | { type: "movie"; playerId: string; movie: string }
  | {
      type: "prompt";
      playerId: string;
      prompt: string;
      seed: number;
      movie: string;
    }
  | { type: "imageReady"; playerId: string; url: string }
  | { type: "imageLoaded"; playerId: string }
  | { type: "guess"; playerId: string; text: string }
  | { type: "next"; playerId: string }
  | { type: "playAgain"; playerId: string }
  | { type: "end"; playerId: string }
  | { type: "reset"; playerId: string };

/** Actions a client can dispatch; the store adds `playerId`. */
export type ClientAction =
  | { type: "join"; name: string; team: Team }
  | { type: "switchTeam"; team: Team }
  | { type: "leave" }
  | { type: "kick"; id: string }
  | { type: "settings"; patch: Partial<Settings> }
  | { type: "start" }
  | { type: "movie"; movie: string }
  | { type: "prompt"; prompt: string; seed: number; movie: string }
  | { type: "imageReady"; url: string }
  | { type: "imageLoaded" }
  | { type: "guess"; text: string }
  | { type: "next" }
  | { type: "playAgain" }
  | { type: "end" }
  | { type: "reset" };
