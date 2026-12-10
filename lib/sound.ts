let audioCtx: AudioContext | null = null;
let muted = false;

if (typeof window !== "undefined") {
  try {
    muted = localStorage.getItem("pp:muted") === "1";
  } catch {
    muted = false;
  }
}

function tone(
  freq: number,
  dur: number,
  type: OscillatorType = "sine",
  gain = 0.05,
  delay = 0,
): void {
  if (muted || typeof window === "undefined") return;
  try {
    if (!audioCtx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return;
      audioCtx = new Ctor();
    }
    const t0 = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    /* audio is a bonus, never a blocker */
  }
}

export const sound = {
  click(): void {
    tone(520, 0.06, "triangle", 0.035);
  },
  correct(): void {
    tone(660, 0.12, "sine", 0.05);
    tone(880, 0.14, "sine", 0.05, 0.11);
    tone(1180, 0.2, "sine", 0.05, 0.23);
  },
  wrong(): void {
    tone(220, 0.16, "sawtooth", 0.045);
    tone(165, 0.22, "sawtooth", 0.045, 0.14);
  },
  tick(): void {
    tone(900, 0.035, "square", 0.018);
  },
  toggle(): boolean {
    muted = !muted;
    try {
      localStorage.setItem("pp:muted", muted ? "1" : "0");
    } catch {
      /* ignore */
    }
    return !muted;
  },
  get muted(): boolean {
    return muted;
  },
};
