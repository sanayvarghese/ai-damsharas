import type { GenStatus } from "./types";
import { sleep } from "./util";

const STYLE =
  ", cinematic film still, dramatic lighting, rich color grading, " +
  "highly detailed, no text, no words, no letters, no watermark";

const WORKER = (process.env.NEXT_PUBLIC_IMAGE_WORKER_URL || "").replace(
  /\/+$/,
  "",
);

export function usingWorker(): boolean {
  return !!WORKER;
}

/** Free fallback: Pollinations' classic API. */
export function pollinationsUrl(prompt: string, seed: number): string {
  const full = `${String(prompt || "").trim()}${STYLE}`;
  return (
    "https://image.pollinations.ai/prompt/" +
    encodeURIComponent(full) +
    `?width=768&height=768&seed=${seed || 42}&nologo=true&model=flux`
  );
}

async function workerGenerate(
  prompt: string,
  seed: number,
  onStatus: (status: GenStatus) => void,
): Promise<string> {
  onStatus({ attempt: 1, max: 1 });
  const res = await fetch(`${WORKER}/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: `${prompt}${STYLE}`, seed }),
  });

  if (!res.ok) {
    let message = "";
    try {
      const data = (await res.json()) as { error?: string };
      message = data?.error || "";
    } catch {
      /* not JSON */
    }
    throw new Error(message || `Image worker returned ${res.status}`);
  }

  const data = (await res.json()) as { url?: string };
  if (!data?.url) throw new Error("Image worker returned no URL");
  onStatus({ done: true });
  return data.url;
}

async function apiGenerate(
  prompt: string,
  seed: number,
  onStatus: (status: GenStatus) => void,
): Promise<string> {
  onStatus({ attempt: 1, max: 1 });
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: `${prompt}${STYLE}`, seed }),
  });

  if (!res.ok) {
    let message = "";
    try {
      const data = (await res.json()) as { error?: string };
      message = data?.error || "";
    } catch {
      /* not JSON */
    }
    throw new Error(message || `Image service returned ${res.status}`);
  }

  const data = (await res.json()) as { url?: string };
  if (!data?.url) throw new Error("Image service returned no URL");
  onStatus({ done: true });
  return data.url;
}

/**
 * Generate one image. Tries the deployed Worker, then the built-in Next.js
 * API route (Cloudflare Workers AI + KV), then Pollinations.
 */
export async function generateImage(
  prompt: string,
  seed: number,
  onStatus: (status: GenStatus) => void,
): Promise<string> {
  if (WORKER) {
    try {
      return await workerGenerate(prompt, seed, onStatus);
    } catch (err) {
      onStatus({
        reason: "error",
        message: err instanceof Error ? err.message : "Worker failed",
      });
      // Fall through to the built-in route.
    }
  }

  try {
    return await apiGenerate(prompt, seed, onStatus);
  } catch (err) {
    onStatus({
      reason: "error",
      message: err instanceof Error ? err.message : "Image service failed",
    });
    // Fall through to the free backup.
  }

  const url = pollinationsUrl(prompt, seed);
  await fetchImage(url, onStatus);
  return url;
}

/**
 * Pollinations' free tier allows one generation per 45s per IP; retry politely
 * and report the wait to the UI.
 */
export async function fetchImage(
  url: string,
  onStatus: (status: GenStatus) => void,
): Promise<string> {
  const maxAttempts = 8;

  for (let i = 0; i < maxAttempts; i++) {
    onStatus({ attempt: i + 1, max: maxAttempts });

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 90000);
    let res: Response;
    try {
      res = await fetch(url, { cache: "force-cache", signal: ctrl.signal });
    } catch {
      clearTimeout(timer);
      onStatus({ retryIn: 4, reason: "network" });
      await sleep(4000);
      continue;
    }
    clearTimeout(timer);

    if (res.ok) {
      try {
        await res.blob();
      } catch {
        /* cache is best-effort */
      }
      onStatus({ done: true });
      return url;
    }

    let retry = 45;
    const ra = parseInt(res.headers.get("Retry-After") || "", 10);
    if (!Number.isNaN(ra)) retry = ra;

    let message = "";
    try {
      const data = (await res.json()) as { error?: { message?: string } };
      if (data?.error?.message) message = data.error.message;
    } catch {
      /* not JSON */
    }

    if (res.status === 402 || res.status === 503) {
      onStatus({
        retryIn: retry,
        reason: res.status === 402 ? "limit" : "busy",
        message,
      });
      await sleep((retry + 1) * 1000);
      continue;
    }

    onStatus({ retryIn: 5, reason: "error", message });
    await sleep(5000);
  }

  throw new Error("Image generation failed");
}
