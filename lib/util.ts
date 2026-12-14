export const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function uuid(): string {
  try {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
  } catch {
    /* fall through */
  }
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function randomCode(len = 5): string {
  let out = "";
  for (let i = 0; i < len; i++) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return out;
}

export function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function initials(name: string): string {
  const parts = String(name || "?")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts[1] ? parts[1][0] : "")).toUpperCase();
}

const STOP = new Set([
  "the",
  "a",
  "an",
  "of",
  "and",
  "in",
  "on",
  "to",
  "for",
  "part",
  "movie",
  "film",
]);

export function norm(s: string): string {
  return String(s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(the|a|an)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    const cur = new Array<number>(n + 1);
    cur[0] = i;
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        prev[j] + 1,
        cur[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[n];
}

export function isCorrect(guess: string, movie: string): boolean {
  const g = norm(guess);
  const m = norm(movie);
  if (!g || !m) return false;
  if (g === m) return true;
  if (g.includes(m)) return true;
  const tol = m.length <= 5 ? 1 : 2;
  return levenshtein(g, m) <= tol;
}

export function titleWords(movie: string): string[] {
  return norm(movie)
    .split(" ")
    .filter((w) => w.length >= 4 && !STOP.has(w));
}

export function mentionsFullTitle(prompt: string, movie: string): boolean {
  const m = norm(movie);
  if (!m) return false;
  return ` ${norm(prompt)} `.includes(` ${m} `);
}

export function mentionsTitleWord(prompt: string, movie: string): boolean {
  const p = ` ${norm(prompt)} `;
  return titleWords(movie).some((w) => p.includes(` ${w} `));
}

export const MIN_PROMPT_WORDS = 8;

export function countWords(s: string): number {
  return String(s || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

export function findBlockedMovieWord(
  prompt: string,
  movie: string,
): string | null {
  if (!movie) return null;
  if (mentionsFullTitle(prompt, movie)) return movie;

  const squashedMovie = norm(movie).replace(/\s+/g, "");
  const squashedPrompt = norm(prompt).replace(/\s+/g, "");
  if (squashedMovie.length >= 4 && squashedPrompt.includes(squashedMovie)) {
    return movie;
  }

  const p = ` ${norm(prompt)} `;
  const hit = titleWords(movie).find((w) => p.includes(` ${w} `));
  return hit ?? null;
}

export interface PromptCraft {
  words: number;
  hasRichWords: boolean;
  hasFraming: boolean;
  hasLayers: boolean;
  rank: "Too short" | "Basic" | "Detailed" | "Director's Cut";
  score: number;
}

const PROMPT_STOP = new Set([
  ...STOP,
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "have",
  "has",
  "had",
  "do",
  "does",
  "did",
  "it",
  "its",
  "this",
  "that",
  "these",
  "those",
  "with",
  "from",
  "by",
  "at",
  "as",
  "or",
  "but",
  "not",
  "very",
  "just",
  "some",
  "one",
  "two",
  "there",
  "here",
  "thing",
  "stuff",
  "something",
  "someone",
  "good",
  "nice",
]);

const FRAMING_RE =
  /\b([a-z]{3,}ing|through|across|toward|towards|into|onto|between|beside|beneath|above|below|behind|inside|outside|around|against|amid|under|over)\b/i;

const MODIFIER_RE =
  /\b([a-z]+-[a-z]+|[a-z]{4,}(?:ous|ful|less|ive|ic|ish|ly|ed))\b/gi;

export function analyzePromptCraft(prompt: string): PromptCraft {
  const words = countWords(prompt);
  const contentWords = new Set(
    norm(prompt)
      .split(" ")
      .filter((w) => w.length >= 3 && !PROMPT_STOP.has(w)),
  );

  const hasRichWords = contentWords.size >= 6;
  const hasFraming = FRAMING_RE.test(prompt);
  const clauses = prompt
    .split(/[,;]+/)
    .map((c) => c.trim())
    .filter(Boolean).length;
  const modifierCount = (prompt.match(MODIFIER_RE) || []).length;
  const hasLayers = clauses >= 2 || modifierCount >= 2;

  const hits =
    (words >= MIN_PROMPT_WORDS ? 1 : 0) +
    (hasRichWords ? 1 : 0) +
    (hasFraming ? 1 : 0) +
    (hasLayers ? 1 : 0);

  let rank: PromptCraft["rank"] = "Basic";
  if (words < MIN_PROMPT_WORDS) rank = "Too short";
  else if (words >= 18 && hits === 4 && contentWords.size >= 10) {
    rank = "Director's Cut";
  } else if (words >= 12 && hits >= 3) {
    rank = "Detailed";
  }

  const wordScore = (Math.min(words, 20) / 20) * 40;
  const richnessScore = (Math.min(contentWords.size, 12) / 12) * 30;
  const structureScore =
    ((hasFraming ? 1 : 0) + (hasLayers ? 1 : 0)) * 15;

  return {
    words,
    hasRichWords,
    hasFraming,
    hasLayers,
    rank,
    score: Math.min(100, Math.round(wordScore + richnessScore + structureScore)),
  };
}

export function fmtTime(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function qrUrl(data: string, size = 360): string {
  return (
    "https://api.qrserver.com/v1/create-qr-code/?size=" +
    `${size}x${size}&margin=10&data=` +
    encodeURIComponent(data)
  );
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

export function readRoomFromUrl(): string {
  if (typeof window === "undefined") return "";
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get("roomid") || params.get("room") || "")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 5);
  } catch {
    return "";
  }
}
