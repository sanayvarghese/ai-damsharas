import type { NetStatus, RoomState, Transport } from "./types";

type Handler = (...args: unknown[]) => void;

function resolveBaseUrl(wsProtocol: boolean): string {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  const raw = (process.env.NEXT_PUBLIC_WS_URL || "").trim();
  const base = (
    raw
      ? raw.replace(/^http:\/\//i, "ws://").replace(/^https:\/\//i, "wss://")
      : `${proto}//${window.location.hostname}:3001`
  )
    .replace(/\/+$/, "")
    .replace(/\/ws$/i, "");

  if (wsProtocol) return base;
  return base.replace(/^wss:\/\//i, "https://").replace(/^ws:\/\//i, "http://");
}

export function getRealtimeHttpUrl(): string | null {
  if (typeof window === "undefined") return null;
  return `${resolveBaseUrl(false)}/`;
}

export async function pingRealtime(
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<boolean> {
  const url = getRealtimeHttpUrl();
  if (!url) return false;

  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  const onParentAbort = () => ac.abort();
  signal?.addEventListener("abort", onParentAbort, { once: true });

  try {
    const res = await fetch(url, {
      method: "GET",
      cache: "no-store",
      signal: ac.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onParentAbort);
  }
}

/**
 * WebSocket transport for the built-in relay in `server.js`.
 * Same event surface as the MQTT fallback, so the store does not care which
 * one is active.
 */
export class WsNet implements Transport {
  ws: WebSocket | null = null;
  code: string | null = null;
  team: 0 | 1 | 2 = 0;
  status: NetStatus = "idle";

  private handlers: Record<string, Handler[]> = {};
  private attempts = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private shouldReconnect = false;

  on(evt: string, fn: Handler): this {
    (this.handlers[evt] ||= []).push(fn);
    return this;
  }

  private emit(evt: string, ...args: unknown[]): void {
    (this.handlers[evt] || []).forEach((fn) => {
      try {
        fn(...args);
      } catch (err) {
        console.error(err);
      }
    });
  }

  private setStatus(s: NetStatus): void {
    if (this.status !== s) {
      this.status = s;
      this.emit("status", s);
    }
  }

  connect(code: string, team: 0 | 1 | 2): void {
    this.code = code;
    this.team = team;
    this.shouldReconnect = true;
    this.attempts = 0;
    this.open();
  }

  private open(): void {
    if (typeof window === "undefined") return;
    this.closeSocket();

    const url = `${resolveBaseUrl(true)}/ws`;
    this.setStatus(this.attempts ? "reconnecting" : "connecting");

    let ws: WebSocket;
    try {
      ws = new WebSocket(url);
    } catch {
      this.scheduleRetry();
      return;
    }
    this.ws = ws;

    ws.onopen = () => {
      if (this.ws !== ws) return;
      this.attempts = 0;
      this.setStatus("connected");
      this.send({ t: "join", room: this.code, team: this.team });
      this.emit("connected");
    };

    ws.onmessage = (ev) => {
      if (this.ws !== ws) return;
      let msg: { t?: string; leaf?: string; data?: unknown };
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (msg.t !== "msg" || !msg.leaf) return;
      const leaf = msg.leaf;
      if (leaf === "state") this.emit("state", msg.data as RoomState);
      else if (leaf === "t1" || leaf === "t2") {
        this.emit("team", leaf === "t1" ? 1 : 2, msg.data);
      } else if (leaf === "act") this.emit("action", msg.data);
      else if (leaf === "ping") this.emit("ping", msg.data);
    };

    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      if (!this.shouldReconnect) {
        this.setStatus("idle");
        return;
      }
      this.attempts++;
      const maxAttempts = process.env.NEXT_PUBLIC_WS_URL ? 6 : 3;
      if (this.attempts >= maxAttempts) {
        this.setStatus("offline");
        this.emit("fallback");
        return;
      }
      this.setStatus("reconnecting");
      this.scheduleRetry();
    };

    ws.onerror = () => {
      /* onclose follows */
    };
  }

  private scheduleRetry(): void {
    if (this.retryTimer) return;
    const delay = Math.min(6000, 500 * Math.pow(1.7, this.attempts));
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      if (this.shouldReconnect) this.open();
    }, delay);
  }

  private closeSocket(): void {
    const ws = this.ws;
    this.ws = null;
    if (ws) {
      try {
        ws.close();
      } catch {
        /* ignore */
      }
    }
  }

  private send(msg: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private pub(leaf: string, data: unknown, retain: boolean): void {
    this.send({ t: "pub", leaf, data, retain });
  }

  publishState(state: RoomState): void {
    this.pub("state", state, true);
  }

  publishTeam(team: 1 | 2, data: unknown): void {
    this.pub(`t${team}`, data, true);
  }

  sendAction(action: unknown): void {
    this.pub("act", action, false);
  }

  ping(data: unknown): void {
    this.pub("ping", data, false);
  }

  setTeam(team: 0 | 1 | 2): void {
    this.team = team;
    this.send({ t: "team", team });
  }

  clearRoom(): void {
    this.pub("state", "", true);
    this.pub("t1", "", true);
    this.pub("t2", "", true);
  }

  disconnect(): void {
    this.shouldReconnect = false;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;
    this.closeSocket();
    this.setStatus("idle");
  }
}
