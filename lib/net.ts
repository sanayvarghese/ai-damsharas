import type { MqttClient } from "mqtt";
import type { NetStatus, RoomState } from "./types";

type Handler = (...args: unknown[]) => void;

const BROKERS = [
  "wss://broker.emqx.io:8084/mqtt",
  "wss://broker.hivemq.com:8884/mqtt",
  "wss://test.mosquitto.org:8081/mqtt",
];

const NS = "promptpictures/v1";

export const topic = (code: string, leaf: string) =>
  `${NS}/r/${code}/${leaf}`;

/**
 * Realtime transport over public MQTT-over-WebSocket brokers.
 * No account, no server. Retained messages let late joiners catch up.
 */
export class Net {
  client: MqttClient | null = null;
  code: string | null = null;
  team: 0 | 1 | 2 = 0;
  brokerIndex = 0;
  status: NetStatus = "idle";

  private handlers: Record<string, Handler[]> = {};
  private connected = false;
  private attempts = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private mqttLib: unknown = null;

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

  async connect(code: string, team: 0 | 1 | 2): Promise<void> {
    this.code = code;
    this.team = team;
    this.brokerIndex = 0;
    this.attempts = 0;
    this.connected = false;

    if (!this.mqttLib) {
      const mod = await import("mqtt");
      this.mqttLib = (mod as { default?: unknown }).default ?? mod;
    }
    this.connectNow();
  }

  private connectNow(): void {
    const lib = this.mqttLib as {
      connect: (url: string, opts: Record<string, unknown>) => MqttClient;
    } | null;
    if (!lib) {
      this.setStatus("offline");
      return;
    }

    const old = this.client;
    this.client = null;
    if (old) {
      try {
        // Keep listeners attached so a late error is handled, not uncaught.
        old.end(true);
      } catch {
        /* ignore */
      }
    }
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;

    const url = BROKERS[this.brokerIndex % BROKERS.length];
    this.setStatus(this.connected ? "reconnecting" : "connecting");

    let client: MqttClient;
    try {
      client = lib.connect(url, {
        clientId: `pp_${Math.random().toString(16).slice(2, 10)}`,
        clean: true,
        reconnectPeriod: 0,
        connectTimeout: 9000,
        keepalive: 30,
      });
    } catch {
      this.nextBroker();
      return;
    }
    this.client = client;

    client.on("connect", () => {
      if (this.client !== client) return;
      this.connected = true;
      this.attempts = 0;
      if (this.retryTimer) clearTimeout(this.retryTimer);
      this.retryTimer = null;
      this.setStatus("connected");
      this.subscribeAll();
      this.emit("connected");
    });

    client.on("message", (t: string, payload: { toString(): string }) => {
      if (this.client !== client) return;
      this.onMessage(t, payload);
    });

    client.on("error", (err: Error) => {
      console.warn("[net]", url, err?.message);
    });

    client.on("close", () => {
      if (this.client !== client) return;
      if (!this.connected) {
        this.nextBroker();
        return;
      }
      this.setStatus("reconnecting");
      this.attempts++;
      if (this.attempts > 3) {
        this.attempts = 0;
        this.brokerIndex++;
      }
      if (this.retryTimer) clearTimeout(this.retryTimer);
      this.retryTimer = setTimeout(() => {
        this.retryTimer = null;
        if (this.client === client) this.connectNow();
      }, 1600);
    });
  }

  private nextBroker(): void {
    if (this.retryTimer) return;
    this.brokerIndex++;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      if (!this.connected) this.connectNow();
    }, 500);
  }

  private subscribeAll(): void {
    if (!this.client || !this.code) return;
    const subs: Record<string, { qos: 0 | 1 | 2 }> = {
      [topic(this.code, "state")]: { qos: 1 },
      [topic(this.code, "act")]: { qos: 1 },
      [topic(this.code, "ping")]: { qos: 0 },
    };
    if (this.team === 1 || this.team === 2) {
      subs[topic(this.code, `t${this.team}`)] = { qos: 1 };
    }
    this.client.subscribe(subs, (err) => {
      if (err) console.warn("[net] subscribe", err.message);
    });
  }

  setTeam(team: 0 | 1 | 2): void {
    if (this.team === team) return;
    const old = this.team;
    this.team = team;
    if (!this.client || this.status !== "connected" || !this.code) return;
    if (old === 1 || old === 2) {
      this.client.unsubscribe(topic(this.code, `t${old}`));
    }
    if (team === 1 || team === 2) {
      this.client.subscribe(topic(this.code, `t${team}`), { qos: 1 });
    }
  }

  private onMessage(t: string, payload: { toString(): string }): void {
    let data: unknown;
    try {
      data = JSON.parse(payload.toString());
    } catch {
      return;
    }
    const leaf = t.split("/").pop();
    if (leaf === "state") this.emit("state", data as RoomState);
    else if (leaf === "t1" || leaf === "t2") {
      this.emit("team", leaf === "t1" ? 1 : 2, data);
    } else if (leaf === "act") this.emit("action", data);
    else if (leaf === "ping") this.emit("ping", data);
  }

  private pub(
    leaf: string,
    obj: unknown,
    opts?: { qos?: 0 | 1 | 2; retain?: boolean },
  ): boolean {
    if (!this.client || this.status !== "connected" || !this.code) return false;
    const payload = typeof obj === "string" ? obj : JSON.stringify(obj);
    this.client.publish(topic(this.code, leaf), payload, {
      qos: opts?.qos ?? 1,
      retain: !!opts?.retain,
    });
    return true;
  }

  publishState(state: RoomState): boolean {
    return this.pub("state", state, { qos: 1, retain: true });
  }

  publishTeam(team: 1 | 2, data: unknown): boolean {
    return this.pub(`t${team}`, data, { qos: 1, retain: true });
  }

  sendAction(action: unknown): boolean {
    return this.pub("act", action, { qos: 1 });
  }

  ping(data: unknown): boolean {
    return this.pub("ping", data, { qos: 0 });
  }

  clearRoom(): void {
    if (!this.client || !this.code) return;
    (["state", "t1", "t2"] as const).forEach((leaf) => {
      this.client?.publish(topic(this.code as string, leaf), "", {
        qos: 1,
        retain: true,
      });
    });
  }

  disconnect(): void {
    const c = this.client;
    this.client = null;
    if (c) {
      try {
        c.end(true);
      } catch {
        /* ignore */
      }
    }
    this.connected = false;
    if (this.retryTimer) clearTimeout(this.retryTimer);
    this.retryTimer = null;
    this.setStatus("idle");
  }
}
