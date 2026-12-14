import type { Member, RoomState, Settings, Team } from "./types";
import {
  clamp,
  countWords,
  findBlockedMovieWord,
  isCorrect,
  MIN_PROMPT_WORDS,
} from "./util";

export const MAX_TEAM = 5;
export const MAX_GUESSES = 3;

export function newState(code: string, hostId: string): RoomState {
  return {
    v: 1,
    code,
    hostId,
    phase: "lobby",
    round: 1,
    turn: 1,
    creatorTeam: 1,
    guesserTeam: 2,
    prompterId: "",
    teams: {
      1: { name: "Team Popcorn", members: [] },
      2: { name: "Team Reel", members: [] },
    },
    scores: { 1: 0, 2: 0 },
    imageUrl: "",
    imageSeed: 0,
    timerEnd: 0,
    now: Date.now(),
    guesses: [],
    guess: null,
    reveal: null,
    settings: { rounds: 3, guessSeconds: 60 },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function memberOf(
  s: RoomState,
  id: string,
): { team: Team; member: Member } | null {
  for (const t of [1, 2] as Team[]) {
    const m = s.teams[t].members.find((x) => x.id === id);
    if (m) return { team: t, member: m };
  }
  return null;
}

export function isMember(s: RoomState, id: string, team: Team): boolean {
  return !!s.teams[team]?.members.some((m) => m.id === id);
}

export function addMember(
  s: RoomState,
  team: Team,
  player: { id: string; name: string },
): { ok: boolean; error?: string } {
  if (team !== 1 && team !== 2) return { ok: false, error: "Pick a team." };
  if (memberOf(s, player.id)) return { ok: false, error: "Already in the room." };
  if (s.teams[team].members.length >= MAX_TEAM) {
    return { ok: false, error: "That team is full." };
  }
  s.teams[team].members.push({
    id: player.id,
    name: String(player.name || "Player").trim().slice(0, 16) || "Player",
  });
  return { ok: true };
}

export function removeMember(s: RoomState, id: string): boolean {
  for (const t of [1, 2] as Team[]) {
    const i = s.teams[t].members.findIndex((m) => m.id === id);
    if (i >= 0) {
      s.teams[t].members.splice(i, 1);
      return true;
    }
  }
  return false;
}

export function moveMember(
  s: RoomState,
  id: string,
  team: Team,
): { ok: boolean; error?: string } {
  if (team !== 1 && team !== 2) return { ok: false, error: "Pick a team." };
  const found = memberOf(s, id);
  if (!found) return { ok: false, error: "Not in the room." };
  if (found.team === team) return { ok: true };
  if (s.teams[team].members.length >= MAX_TEAM) {
    return { ok: false, error: "That team is full." };
  }
  const from = s.teams[found.team].members;
  from.splice(from.indexOf(found.member), 1);
  s.teams[team].members.push(found.member);
  return { ok: true };
}

function pickPrompter(s: RoomState): string {
  const members = s.teams[s.guesserTeam].members;
  if (!members.length) return "";
  return members[(s.round - 1) % members.length].id;
}

export function start(s: RoomState): { ok: boolean; error?: string } {
  if (s.phase !== "lobby") return { ok: false, error: "The game already started." };
  // Minimum-player requirement is intentionally off: the host can start with
  // any roster, including an empty team, and skip turns as needed.
  s.phase = "secret";
  s.round = 1;
  s.turn = 1;
  s.creatorTeam = 1;
  s.guesserTeam = 2;
  s.prompterId = pickPrompter(s);
  s.scores = { 1: 0, 2: 0 };
  s.imageUrl = "";
  s.imageSeed = 0;
  s.timerEnd = 0;
  s.guesses = [];
  s.guess = null;
  s.reveal = null;
  return { ok: true };
}

export function setMovie(
  s: RoomState,
  movie: string,
): { ok: boolean; error?: string; movie?: string } {
  if (s.phase !== "secret") return { ok: false, error: "Not the movie phase." };
  const clean = String(movie || "").trim().slice(0, 60);
  if (!clean) return { ok: false, error: "Type a movie name." };
  if (
    !s.prompterId ||
    !s.teams[s.guesserTeam].members.some((m) => m.id === s.prompterId)
  ) {
    s.prompterId = pickPrompter(s);
  }
  s.phase = "prompt";
  return { ok: true, movie: clean };
}

export function setPrompt(
  s: RoomState,
  prompt: string,
  movie: string,
  seed: number,
): { ok: boolean; error?: string; prompt?: string } {
  if (s.phase !== "prompt") return { ok: false, error: "Not the prompt phase." };
  const clean = String(prompt || "").trim().slice(0, 500);
  if (countWords(clean) < MIN_PROMPT_WORDS) {
    return { ok: false, error: `Write at least ${MIN_PROMPT_WORDS} words.` };
  }
  const blocked = findBlockedMovieWord(clean, movie);
  if (blocked) {
    return { ok: false, error: `Remove "${blocked}" from the prompt.` };
  }
  s.phase = "generating";
  s.imageUrl = "";
  s.imageSeed = seed || Math.floor(Math.random() * 1e9);
  return { ok: true, prompt: clean };
}

export function imageReady(
  s: RoomState,
  url: string,
): { ok: boolean } {
  if (s.phase !== "generating") return { ok: false };
  s.imageUrl = url;
  s.phase = "guess";
  s.timerEnd = 0; // the timer starts once the guesser's image has loaded
  s.guesses = [];
  return { ok: true };
}

/** Called by the guesser's device when the image finishes loading. */
export function startTimer(s: RoomState): { ok: boolean } {
  if (s.phase !== "guess" || s.timerEnd) return { ok: false };
  s.timerEnd = Date.now() + s.settings.guessSeconds * 1000;
  return { ok: true };
}

export function submitGuess(
  s: RoomState,
  text: string,
  movie: string,
  prompt: string,
  playerName: string,
): { ok: boolean; error?: string; correct?: boolean; done?: boolean } {
  if (s.phase !== "guess") return { ok: false };
  const clean = String(text || "").trim().slice(0, 60);
  if (!clean) return { ok: false, error: "Type a guess." };

  if (!Array.isArray(s.guesses)) s.guesses = [];
  const correct = isCorrect(clean, movie);
  s.guesses.push(clean);
  s.guess = { text: clean, correct, by: playerName || "", at: Date.now() };

  if (correct) {
    s.reveal = {
      movie,
      prompt,
      guessText: clean,
      correct: true,
      guesserTeam: s.guesserTeam,
      creatorTeam: s.creatorTeam,
      timeout: false,
    };
    s.scores[s.guesserTeam] += 1;
    s.phase = "reveal";
    s.timerEnd = 0;
    return { ok: true, correct: true, done: true };
  }

  if (s.guesses.length >= MAX_GUESSES) {
    s.reveal = {
      movie,
      prompt,
      guessText: clean,
      correct: false,
      guesserTeam: s.guesserTeam,
      creatorTeam: s.creatorTeam,
      timeout: false,
    };
    s.phase = "reveal";
    s.timerEnd = 0;
    return { ok: true, correct: false, done: true };
  }

  return { ok: true, correct: false, done: false };
}

export function timeUp(
  s: RoomState,
  movie: string,
  prompt: string,
): { ok: boolean } {
  if (s.phase !== "guess") return { ok: false };
  const last = Array.isArray(s.guesses) && s.guesses.length
    ? s.guesses[s.guesses.length - 1]
    : "";
  s.guess = { text: last, correct: false, by: "", at: Date.now(), timeout: true };
  s.reveal = {
    movie,
    prompt,
    guessText: last,
    correct: false,
    guesserTeam: s.guesserTeam,
    creatorTeam: s.creatorTeam,
    timeout: true,
  };
  s.phase = "reveal";
  s.timerEnd = 0;
  return { ok: true };
}

export function nextTurn(s: RoomState): { ok: boolean; over?: boolean } {
  if (s.phase !== "reveal") return { ok: false };
  if (s.turn === 2) {
    if (s.round >= s.settings.rounds) {
      s.phase = "over";
      s.timerEnd = 0;
      return { ok: true, over: true };
    }
    s.round += 1;
    s.turn = 1;
  } else {
    s.turn = 2;
  }
  s.creatorTeam = s.turn;
  s.guesserTeam = s.turn === 1 ? 2 : 1;
  s.prompterId = pickPrompter(s);
  s.imageUrl = "";
  s.imageSeed = 0;
  s.timerEnd = 0;
  s.guesses = [];
  s.guess = null;
  s.reveal = null;
  s.phase = "secret";
  return { ok: true };
}

export function end(s: RoomState): { ok: boolean } {
  s.phase = "over";
  s.timerEnd = 0;
  return { ok: true };
}

export function reset(s: RoomState): { ok: boolean } {
  s.phase = "lobby";
  s.round = 1;
  s.turn = 1;
  s.creatorTeam = 1;
  s.guesserTeam = 2;
  s.prompterId = "";
  s.scores = { 1: 0, 2: 0 };
  s.imageUrl = "";
  s.imageSeed = 0;
  s.timerEnd = 0;
  s.guesses = [];
  s.guess = null;
  s.reveal = null;
  return { ok: true };
}

export function playAgain(s: RoomState): { ok: boolean; error?: string } {
  // Minimum-player requirement is intentionally off.
  s.phase = "secret";
  s.round = 1;
  s.turn = 1;
  s.creatorTeam = 1;
  s.guesserTeam = 2;
  s.prompterId = pickPrompter(s);
  s.scores = { 1: 0, 2: 0 };
  s.imageUrl = "";
  s.imageSeed = 0;
  s.timerEnd = 0;
  s.guesses = [];
  s.guess = null;
  s.reveal = null;
  return { ok: true };
}

export function setSettings(
  s: RoomState,
  patch: Partial<Settings>,
): { ok: boolean; error?: string } {
  if (s.phase !== "lobby") {
    return { ok: false, error: "Settings lock after the start." };
  }
  if (patch.rounds != null) {
    s.settings.rounds = clamp(Number(patch.rounds) || 3, 2, 4);
  }
  if (patch.guessSeconds != null) {
    s.settings.guessSeconds = clamp(Number(patch.guessSeconds) || 60, 30, 120);
  }
  return { ok: true };
}
