"use client";

import { create } from "zustand";
import confetti from "canvas-confetti";
import { Net } from "./net";
import { WsNet } from "./wsnet";
import * as G from "./game";
import { generateImage } from "./image";
import { sound } from "./sound";
import {
  copyText,
  countWords,
  findBlockedMovieWord,
  MIN_PROMPT_WORDS,
  randomCode,
  readRoomFromUrl,
  uuid,
} from "./util";
import type {
  Action,
  ClientAction,
  GenStatus,
  Me,
  NetStatus,
  RoomState,
  Team,
  Transport,
  View,
} from "./types";

/* ---------- module-level runtime ---------- */

let guessTimer: ReturnType<typeof setTimeout> | null = null;
let revealTimer: ReturnType<typeof setTimeout> | null = null;
let timerKey = "";
let celebrated = "";
let generatedFor = "";

function loadId(): string {
  if (typeof window === "undefined") return "pending";
  try {
    // Per-tab identity: multiple tabs in one browser must be different players.
    let id = sessionStorage.getItem("pp:id");
    if (!id) {
      id = uuid();
      sessionStorage.setItem("pp:id", id);
    }
    return id;
  } catch {
    return uuid();
  }
}

function saveSession(data: { code: string; name: string; team: number }) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem("pp:active", JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

function setRoomUrl(code: string | null) {
  if (typeof window === "undefined") return;
  try {
    const url = code ? `?roomid=${code}` : window.location.pathname;
    window.history.replaceState(null, "", url);
  } catch {
    /* ignore */
  }
}

function clearSession() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem("pp:active");
    sessionStorage.removeItem("pp:secret");
  } catch {
    /* ignore */
  }
}

function loadSession(): {
  code: string;
  name: string;
  team: 0 | 1 | 2;
} | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem("pp:active");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSecret(s: GameStore) {
  if (typeof window === "undefined" || !s.room) return;
  try {
    sessionStorage.setItem(
      "pp:secret",
      JSON.stringify({
        code: s.room.code,
        movie: s.secretMovie,
        prompt: s.secretPrompt,
        round: s.room.round,
        turn: s.room.turn,
      }),
    );
  } catch {
    /* ignore */
  }
}

function readSecret(): {
  code: string;
  movie: string;
  prompt: string;
  round: number;
  turn: number;
} | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem("pp:secret");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/* ---------- store ---------- */

export interface GameStore {
  me: Me;
  room: RoomState | null;
  view: View;
  isHost: boolean;
  netStatus: NetStatus;
  secretMovie: string;
  secretPrompt: string;
  teamData: { movie?: string } | null;
  genStatus: GenStatus | null;
  lastHostSeen: number;
  clockOffset: number;
  createRole: "host" | Team;
  joinTeam: Team;
  prefillCode: string;
  qrOpen: boolean;
  toast: { id: number; msg: string } | null;
  pendingJoin: { code: string; name: string; team: Team } | null;
  net: Transport | null;
  initialized: boolean;

  init: () => void;
  setView: (v: View) => void;
  setCreateRole: (r: "host" | Team) => void;
  setJoinTeam: (t: Team) => void;
  setPrefillCode: (c: string) => void;
  openQr: () => void;
  closeQr: () => void;
  showToast: (msg: string) => void;
  clearToast: () => void;
  setGenStatus: (s: GenStatus | null) => void;
  createRoom: (name: string) => void;
  joinRoom: (code: string, name: string, team: Team) => void;
  leaveRoom: (silent?: boolean) => void;
  dispatch: (a: ClientAction) => void;
  submitPrompt: (prompt: string) => void;
  takeover: () => void;
  hostNext: () => void;
  hostSkip: () => void;
  copyCode: () => Promise<void>;
}

type Get = () => GameStore;
type Set = (partial: Partial<GameStore>) => void;

function publish(get: Get, set: Set) {
  const s = get();
  const room = s.room;
  if (!room) return;
  room.now = Date.now();
  room.updatedAt = room.now;
  room.v = (room.v || 0) + 1;
  s.net?.publishState(room);
  set({ room: { ...room }, lastHostSeen: Date.now() });
  maybeCelebrate(get);
  scheduleHostTimers(get, set);
}

function maybeCelebrate(get: Get) {
  const s = get();
  const room = s.room;
  if (!room || room.phase !== "reveal" || !room.reveal) return;
  const key = `${room.round}:${room.turn}`;
  if (celebrated === key) return;
  celebrated = key;
  if (room.reveal.correct) {
    confetti({
      particleCount: 110,
      spread: 78,
      origin: { y: 0.62 },
      colors: ["#f5a83c", "#9b7ff0", "#e0492f", "#fdf3dc", "#4a3a75"],
      disableForReducedMotion: true,
    });
    sound.correct();
  } else {
    sound.wrong();
  }
}

function scheduleRevealAdvance(get: Get, set: Set) {
  if (revealTimer) clearTimeout(revealTimer);
  revealTimer = setTimeout(() => {
    const s = get();
    if (s.isHost && s.room && s.room.phase === "reveal") advanceTurn(get, set);
  }, 12000);
}

function scheduleHostTimers(get: Get, set: Set) {
  const s = get();
  if (!s.isHost || !s.room) return;
  const room = s.room;
  const key = `${room.phase}:${room.round}:${room.turn}:${room.timerEnd}`;
  if (timerKey === key) return;
  timerKey = key;
  if (guessTimer) clearTimeout(guessTimer);
  if (revealTimer) clearTimeout(revealTimer);

  if (room.phase === "guess" && room.timerEnd) {
    const ms = Math.max(0, room.timerEnd - Date.now());
    guessTimer = setTimeout(() => {
      const cur = get();
      if (cur.isHost && cur.room && cur.room.phase === "guess") {
        G.timeUp(cur.room, cur.secretMovie, cur.secretPrompt);
        publish(get, set);
        scheduleRevealAdvance(get, set);
      }
    }, ms + 80);
  }

  if (room.phase === "reveal") scheduleRevealAdvance(get, set);
}

function advanceTurn(get: Get, set: Set) {
  const s = get();
  if (!s.room || s.room.phase !== "reveal") return;
  const res = G.nextTurn(s.room);
  if (!res.ok) return;
  set({ secretMovie: "", secretPrompt: "", teamData: null, genStatus: null });
  celebrated = "";
  generatedFor = "";
  s.net?.publishTeam(1, {});
  s.net?.publishTeam(2, {});
  publish(get, set);
}

async function startGeneration(
  get: Get,
  set: Set,
  prompt: string,
  seed: number,
) {
  const s = get();
  if (!s.room) return;
  const key = `${s.room.round}:${s.room.turn}`;
  if (generatedFor === key) return;
  generatedFor = key;
  set({ genStatus: { attempt: 1 } });
  try {
    const url = await generateImage(prompt, seed, (st) => set({ genStatus: st }));
    get().dispatch({ type: "imageReady", url });
  } catch {
    generatedFor = "";
    set({ genStatus: { reason: "error" } });
    get().showToast("The image did not develop. Ask the host to skip this turn.");
  }
}

function handleAction(a: Action, get: Get, set: Set) {
  const s = get();
  const room = s.room;
  if (!room) return;
  const pid = a.playerId;

  switch (a.type) {
    case "join": {
      if (room.phase !== "lobby" && !G.memberOf(room, pid)) return;
      const res = G.addMember(room, a.team, { id: pid, name: a.name });
      if (res.ok) publish(get, set);
      break;
    }
    case "switchTeam": {
      if (room.phase !== "lobby") return;
      const res = G.moveMember(room, pid, a.team);
      if (res.ok) publish(get, set);
      break;
    }
    case "leave": {
      if (G.removeMember(room, pid)) publish(get, set);
      break;
    }
    case "kick": {
      if (!s.isHost) return;
      if (G.removeMember(room, a.id)) publish(get, set);
      break;
    }
    case "settings": {
      if (!s.isHost) return;
      const res = G.setSettings(room, a.patch);
      if (res.ok) publish(get, set);
      break;
    }
    case "start": {
      if (!s.isHost) return;
      const res = G.start(room);
      if (!res.ok) {
        get().showToast(res.error || "Could not start.");
        return;
      }
      set({
        secretMovie: "",
        secretPrompt: "",
        teamData: null,
        genStatus: null,
      });
      celebrated = "";
      generatedFor = "";
      s.net?.publishTeam(1, {});
      s.net?.publishTeam(2, {});
      publish(get, set);
      break;
    }
    case "movie": {
      if (!G.isMember(room, pid, room.creatorTeam)) return;
      const res = G.setMovie(room, a.movie);
      if (!res.ok) {
        get().showToast(res.error || "Could not save the movie.");
        return;
      }
      set({ secretMovie: res.movie || "" });
      saveSecret(get());
      const payload = {
        movie: res.movie,
        prompterId: room.prompterId,
        round: room.round,
        turn: room.turn,
      };
      s.net?.publishTeam(room.creatorTeam, payload);
      s.net?.publishTeam(room.guesserTeam, payload);
      publish(get, set);
      break;
    }
    case "prompt": {
      if (!G.isMember(room, pid, room.guesserTeam)) return;
      if (room.prompterId && pid !== room.prompterId) return;
      const movie = s.secretMovie || a.movie || "";
      const res = G.setPrompt(room, a.prompt, movie, a.seed);
      if (!res.ok) {
        get().showToast(res.error || "Could not save the prompt.");
        return;
      }
      set({
        secretPrompt: res.prompt || "",
        ...(s.secretMovie ? {} : { secretMovie: a.movie }),
      });
      saveSecret(get());
      publish(get, set);
      break;
    }
    case "imageReady": {
      if (!G.isMember(room, pid, room.guesserTeam)) return;
      if (room.prompterId && pid !== room.prompterId) return;
      const res = G.imageReady(room, a.url);
      if (res.ok) publish(get, set);
      break;
    }
    case "imageLoaded": {
      if (!G.isMember(room, pid, room.guesserTeam)) return;
      const res = G.startTimer(room);
      if (res.ok) publish(get, set);
      break;
    }
    case "guess": {
      if (!G.isMember(room, pid, room.guesserTeam)) return;
      if (
        room.teams[room.guesserTeam].members.length > 1 &&
        pid === room.prompterId
      ) {
        return;
      }
      const member = G.memberOf(room, pid);
      const res = G.submitGuess(
        room,
        a.text,
        s.secretMovie,
        s.secretPrompt,
        member?.member.name || "",
      );
      if (!res.ok) {
        get().showToast(res.error || "Could not submit.");
        return;
      }
      publish(get, set);
      if (res.done) scheduleRevealAdvance(get, set);
      break;
    }
    case "next": {
      if (!s.isHost) return;
      advanceTurn(get, set);
      break;
    }
    case "playAgain": {
      if (!s.isHost) return;
      const res = G.playAgain(room);
      if (!res.ok) {
        get().showToast(res.error || "Could not restart.");
        return;
      }
      set({
        secretMovie: "",
        secretPrompt: "",
        teamData: null,
        genStatus: null,
      });
      celebrated = "";
      generatedFor = "";
      s.net?.publishTeam(1, {});
      s.net?.publishTeam(2, {});
      publish(get, set);
      break;
    }
    case "end": {
      if (!s.isHost) return;
      G.end(room);
      publish(get, set);
      break;
    }
    case "reset": {
      if (!s.isHost) return;
      G.reset(room);
      publish(get, set);
      break;
    }
  }
}

export const useGame = create<GameStore>((set, get) => ({
  me: { id: "pending", name: "", team: 0 },
  room: null,
  view: "home",
  isHost: false,
  netStatus: "idle",
  secretMovie: "",
  secretPrompt: "",
  teamData: null,
  genStatus: null,
  lastHostSeen: 0,
  clockOffset: 0,
  createRole: "host",
  joinTeam: 1,
  prefillCode: "",
  qrOpen: false,
  toast: null,
  pendingJoin: null,
  net: null,
  initialized: false,

  init: () => {
    if (get().initialized) return;
    const id = loadId();
    const ws = new WsNet();
    const mqtt = new Net();
    let active: Transport = ws;

    const wire = (net: Transport) => {
      net.on("status", () => {
        if (active === net) set({ netStatus: net.status });
      });

      net.on("connected", () => {
        const cur = get();
        if (cur.pendingJoin) {
          net.sendAction({
            type: "join",
            playerId: cur.me.id,
            name: cur.pendingJoin.name,
            team: cur.pendingJoin.team,
          });
        }
        if (cur.isHost && cur.room) publish(get, set);
      });

      net.on("state", (data) => {
        const room = data as RoomState;
        if (!room || !room.code) return;
        const cur = get();
        const now = Date.now();
        set({
          lastHostSeen: now,
          clockOffset: (room.now || now) - now,
        });

        if (
          cur.isHost &&
          cur.room &&
          room.hostId === cur.me.id &&
          room.v <= cur.room.v
        ) {
          return;
        }

        const wasHost = cur.isHost;
        const isHost = room.hostId === cur.me.id;
        set({ room, isHost });

        if (wasHost && !isHost) {
          if (guessTimer) clearTimeout(guessTimer);
          if (revealTimer) clearTimeout(revealTimer);
          timerKey = "";
        }

        if (cur.pendingJoin && room.code === cur.pendingJoin.code) {
          const inRoom =
            room.teams[1].members.some((m) => m.id === cur.me.id) ||
            room.teams[2].members.some((m) => m.id === cur.me.id);
          if (inRoom) {
            set({ pendingJoin: null });
          } else {
            // The host may have connected after us; re-send until we land.
            net.sendAction({
              type: "join",
              playerId: cur.me.id,
              name: cur.pendingJoin.name,
              team: cur.pendingJoin.team,
            });
          }
        }

        const sec = readSecret();
        if (
          sec &&
          sec.code === room.code &&
          sec.round === room.round &&
          sec.turn === room.turn
        ) {
          set({
            secretMovie: sec.movie || "",
            secretPrompt: sec.prompt || "",
          });
        }

        maybeCelebrate(get);
        if (isHost) scheduleHostTimers(get, set);
      });

      net.on("team", (team, data) => {
        const cur = get();
        if (cur.me.team !== team) return;
        const td = data as { movie?: string; prompterId?: string };
        const canSee =
          cur.me.team === cur.room?.creatorTeam ||
          cur.me.id === cur.room?.prompterId ||
          (!!td?.prompterId && td.prompterId === cur.me.id);
        if (!canSee) return;
        set({
          teamData: td,
          ...(td?.movie ? { secretMovie: td.movie } : {}),
        });
      });

      net.on("ping", (data) => {
        const d = data as { hostId?: string };
        if (d?.hostId) set({ lastHostSeen: Date.now() });
      });

      net.on("action", (a) => {
        const cur = get();
        if (!cur.isHost || !cur.room) return;
        handleAction(a as Action, get, set);
      });
    };

    wire(ws);
    wire(mqtt);

    ws.on("fallback", () => {
      if (active !== ws) return;
      ws.disconnect();
      active = mqtt;
      set({ net: mqtt, netStatus: "connecting" });
      const cur = get();
      if (cur.room) mqtt.connect(cur.room.code, cur.me.team);
      else if (cur.pendingJoin) {
        mqtt.connect(cur.pendingJoin.code, cur.pendingJoin.team);
      }
    });

    set({ net: ws, initialized: true, me: { ...get().me, id } });

    setInterval(() => {
      const cur = get();
      if (cur.isHost && cur.room && cur.net?.status === "connected") {
        cur.net.ping({ hostId: cur.me.id, t: Date.now() });
      }
    }, 5000);

    if (typeof window !== "undefined") {
      window.addEventListener("popstate", () => {
        const code = readRoomFromUrl();
        const cur = get();
        if (!code) {
          if (cur.room) cur.leaveRoom(true);
          else set({ view: "home" });
        } else if (!cur.room) {
          set({ view: "join", prefillCode: code });
        }
      });
    }

    const urlCode = readRoomFromUrl();
    const sess = loadSession();

    if (urlCode) {
      if (sess?.code === urlCode) {
        if (sess.team === 0) {
          // Host-only: reconnect and adopt the retained state.
          set({
            me: { ...get().me, name: sess.name, team: 0 },
            view: "joining",
            pendingJoin: null,
          });
          get().net?.connect(urlCode, 0);
        } else {
          get().joinRoom(urlCode, sess.name, sess.team);
        }
      } else {
        set({ view: "join", prefillCode: urlCode });
      }
    } else {
      // No room in the URL: start clean on the main page.
      clearSession();
      set({ view: "home" });
    }
  },

  setView: (v) => set({ view: v }),
  setCreateRole: (r) => set({ createRole: r }),
  setJoinTeam: (t) => set({ joinTeam: t }),
  setPrefillCode: (c) => set({ prefillCode: c }),
  openQr: () => set({ qrOpen: true }),
  closeQr: () => set({ qrOpen: false }),
  setGenStatus: (s) => set({ genStatus: s }),

  showToast: (msg) => {
    const id = Date.now();
    set({ toast: { id, msg } });
    setTimeout(() => {
      if (get().toast?.id === id) set({ toast: null });
    }, 2800);
  },
  clearToast: () => set({ toast: null }),

  createRoom: (name) => {
    const s = get();
    if (!s.net) return;
    const role = s.createRole;
    const team: 0 | Team = role === "host" ? 0 : role;
    const code = randomCode(5);
    const playerName = String(name || "").trim().slice(0, 16) || "Host";
    const room = G.newState(code, s.me.id);
    if (team) G.addMember(room, team, { id: s.me.id, name: playerName });

    set({
      me: { ...s.me, name: playerName, team },
      room,
      isHost: true,
      view: "home",
      secretMovie: "",
      secretPrompt: "",
      teamData: null,
      genStatus: null,
      pendingJoin: null,
    });
    saveSession({ code, name: playerName, team });
    setRoomUrl(code);
    s.net.connect(code, team);
    get().showToast(`Room ${code} created`);
  },

  joinRoom: (code, name, team) => {
    const clean = String(code || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 5);
    if (clean.length < 4) {
      get().showToast("Enter the room code.");
      return;
    }
    const s = get();
    if (!s.net) return;
    const playerName = String(name || "").trim().slice(0, 16) || "Player";

    set({
      me: { ...s.me, name: playerName, team },
      room: null,
      isHost: false,
      view: "joining",
      secretMovie: "",
      secretPrompt: "",
      teamData: null,
      genStatus: null,
      pendingJoin: { code: clean, name: playerName, team },
    });
    saveSession({ code: clean, name: playerName, team });
    setRoomUrl(clean);
    s.net.connect(clean, team);

    setTimeout(() => {
      const cur = get();
      if (!cur.room && cur.pendingJoin?.code === clean) {
        cur.showToast("Could not find that room. Check the code.");
        set({ pendingJoin: null, view: "join" });
        cur.net?.disconnect();
      }
    }, 7000);
  },

  leaveRoom: (silent) => {
    const s = get();
    if (s.room) {
      if (s.isHost) {
        if (
          !silent &&
          typeof window !== "undefined" &&
          !window.confirm("End the room for everyone?")
        ) {
          return;
        }
        s.net?.clearRoom();
      } else {
        s.net?.sendAction({ type: "leave", playerId: s.me.id });
      }
    }
    s.net?.disconnect();
    clearSession();
    setRoomUrl(null);
    set({
      room: null,
      isHost: false,
      view: "home",
      secretMovie: "",
      secretPrompt: "",
      teamData: null,
      pendingJoin: null,
      qrOpen: false,
    });
  },

  dispatch: (a) => {
    const s = get();
    const action = { ...a, playerId: s.me.id } as Action;
    if (s.isHost) handleAction(action, get, set);
    else s.net?.sendAction(action);
  },

  submitPrompt: (prompt) => {
    const s = get();
    const room = s.room;
    if (!room || room.phase !== "prompt") return;
    if (s.me.team !== room.guesserTeam) return;
    if (room.prompterId && s.me.id !== room.prompterId) return;
    const movie = s.secretMovie || s.teamData?.movie || "";
    if (countWords(prompt) < MIN_PROMPT_WORDS) {
      get().showToast(`Write at least ${MIN_PROMPT_WORDS} words.`);
      return;
    }
    const blocked = findBlockedMovieWord(prompt, movie);
    if (blocked) {
      get().showToast(`Remove "${blocked}" from the prompt.`);
      return;
    }
    const seed = Math.floor(Math.random() * 1e9);
    get().dispatch({ type: "prompt", prompt, seed, movie });
    void startGeneration(get, set, prompt, seed);
  },

  takeover: () => {
    const s = get();
    const room = s.room;
    if (!room) return;
    room.hostId = s.me.id;
    room.v = (room.v || 0) + 1;
    room.now = Date.now();
    set({ isHost: true, lastHostSeen: Date.now(), room: { ...room } });
    s.net?.publishState(room);
    get().showToast("You are the host now.");
    scheduleHostTimers(get, set);
  },

  hostNext: () => {
    const s = get();
    if (!s.isHost || !s.room) return;
    if (s.room.phase === "reveal") {
      advanceTurn(get, set);
    } else if (s.room.phase === "guess") {
      G.timeUp(s.room, s.secretMovie, s.secretPrompt);
      publish(get, set);
      scheduleRevealAdvance(get, set);
    }
  },

  hostSkip: () => {
    const s = get();
    const room = s.room;
    if (!s.isHost || !room) return;
    if (room.phase === "guess") {
      G.timeUp(room, s.secretMovie, s.secretPrompt);
      publish(get, set);
      scheduleRevealAdvance(get, set);
      return;
    }
    if (room.phase === "reveal") {
      advanceTurn(get, set);
      return;
    }
    if (
      room.phase === "secret" ||
      room.phase === "prompt" ||
      room.phase === "generating"
    ) {
      room.phase = "reveal";
      room.reveal = {
        movie: s.secretMovie || "—",
        prompt: s.secretPrompt || "—",
        guessText: "",
        correct: false,
        guesserTeam: room.guesserTeam,
        creatorTeam: room.creatorTeam,
        timeout: true,
        skipped: true,
      };
      room.timerEnd = 0;
      publish(get, set);
      scheduleRevealAdvance(get, set);
    }
  },

  copyCode: async () => {
    const s = get();
    if (!s.room) return;
    const ok = await copyText(s.room.code);
    get().showToast(ok ? "Code copied!" : `The code is ${s.room.code}`);
  },
}));
