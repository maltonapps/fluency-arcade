import {
  ENVELOPE,
  fillNoise,
  isUiSound,
  type SoundName,
  SOUNDS,
  type Voice,
} from "@fluency-arcade/core/features/sound/soundBank";

import { soundOn, storeSoundOn } from "./soundSetting.ts";
import { unlockSpeech } from "./speechUnlock.ts";

/*
 * The sound effects synth (ADR 0016): the only module that touches Web Audio.
 * Each sound in the bank is played as one oscillator (or noise burst) per
 * voice, each through its own envelope, into one master gain.
 */

/** Every voice starts this far ahead, so the first is never scheduled in the past. */
const LEAD_S = 0.01;
/** A source stops this long after its envelope ends. */
const STOP_AFTER_S = 0.01;
/** A second play of the same sound this soon after the first is dropped (React's dev Strict Mode, two controller frames). */
const DEDUPE_MS = 50;
/** At most one UI sound starts in this window; the rest are dropped, so mashing or key repeat ticks instead of buzzing. */
const UI_GAP_MS = 60;

/*
 * The parts of Web Audio the synth uses. A real AudioContext fits them, and
 * so does the tests' fake.
 */
interface SoundParam {
  value: number;
  setValueAtTime(value: number, time: number): unknown;
  linearRampToValueAtTime(value: number, time: number): unknown;
  exponentialRampToValueAtTime(value: number, time: number): unknown;
}

interface SoundNode {
  connect(destination: SoundNode): unknown;
}

interface SoundGain extends SoundNode {
  readonly gain: SoundParam;
}

interface SoundSource extends SoundNode {
  start(when: number): void;
  stop(when: number): void;
}

interface SoundOscillator extends SoundSource {
  type: OscillatorType;
  readonly frequency: SoundParam;
}

interface SoundBuffer {
  getChannelData(channel: number): Float32Array;
}

interface SoundBufferSource extends SoundSource {
  buffer: SoundBuffer | null;
}

export interface SoundContext {
  readonly state: string;
  readonly currentTime: number;
  readonly sampleRate: number;
  readonly destination: SoundNode;
  createGain(): SoundGain;
  createOscillator(): SoundOscillator;
  createBuffer(
    channels: number,
    length: number,
    sampleRate: number,
  ): SoundBuffer;
  createBufferSource(): SoundBufferSource;
  resume(): Promise<void>;
}

/** What happened to a play: the development sound log prints it. */
type PlayResult =
  "played" | "dropped" | "muted" | "hidden" | "locked" | "unsupported";

const isDev = process.env.NODE_ENV === "development";

function warn(error: unknown) {
  if (isDev) {
    console.warn("[sound]", error);
  }
}

export interface SoundPlayer {
  /** Plays a sound now, unless it is off, the tab is hidden or audio isn't unlocked; such sounds are dropped, never queued. */
  play: (name: SoundName) => void;
  /**
   * Plays a press's UI sound (`click`, `toggle`) once the press has been
   * handled: if the press opened or closed a dialog, only the dialog's sound
   * plays. A second press sound in the same press replaces the first.
   */
  playPress: (name: "click" | "toggle") => void;
  /** Creates or resumes the audio context; call it inside a gesture. Resolves to whether audio now runs. */
  unlock: () => Promise<boolean>;
}

export function createSoundPlayer({
  createContext,
  enabled,
  hidden,
  now,
}: {
  /** Makes the page's one audio context, the first time audio unlocks; null where there is no Web Audio. */
  createContext: (() => SoundContext) | null;
  enabled: () => boolean;
  hidden: () => boolean;
  /** A clock in ms, for the same-sound dedupe. */
  now: () => number;
}): SoundPlayer {
  let ctx: SoundContext | null = null;
  let master: SoundGain | null = null;
  let noise: SoundBuffer | null = null;
  const lastPlayed = new Map<SoundName, number>();
  let lastUi: number | null = null;
  let pendingPress: ReturnType<typeof setTimeout> | null = null;

  const noiseBuffer = (context: SoundContext) => {
    if (!noise) {
      noise = context.createBuffer(
        1,
        Math.round(ENVELOPE.noiseS * context.sampleRate),
        context.sampleRate,
      );
      fillNoise(noise.getChannelData(0));
    }

    return noise;
  };

  const masterGain = (context: SoundContext) => {
    if (!master) {
      master = context.createGain();
      master.gain.value = ENVELOPE.masterLevel;
      master.connect(context.destination);
    }

    return master;
  };

  const playVoice = (
    context: SoundContext,
    out: SoundGain,
    voice: Voice,
    at: number,
  ) => {
    const start = at + voice.start / 1000;
    const end = start + voice.length / 1000;
    const gain = context.createGain();

    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(voice.level, start + ENVELOPE.attackS);
    gain.gain.setValueAtTime(
      voice.level,
      Math.max(start + ENVELOPE.attackS, end - ENVELOPE.releaseS),
    );
    gain.gain.exponentialRampToValueAtTime(ENVELOPE.silent, end);
    gain.connect(out);

    let source: SoundSource;

    if (voice.wave === "noise") {
      const burst = context.createBufferSource();

      burst.buffer = noiseBuffer(context);
      source = burst;
    } else {
      const osc = context.createOscillator();

      osc.type = voice.wave;
      osc.frequency.setValueAtTime(voice.freq, start);

      if (voice.slideTo != null) {
        osc.frequency.linearRampToValueAtTime(voice.slideTo, end);
      }

      source = osc;
    }

    source.connect(gain);
    source.start(start);
    source.stop(end + STOP_AFTER_S);
  };

  const result = (): PlayResult => {
    if (!enabled()) {
      return "muted";
    }

    if (hidden()) {
      return "hidden";
    }

    if (!createContext) {
      return "unsupported";
    }

    // Not unlocked by a gesture yet, or suspended since (an iPhone call, a sleeping background tab).
    if (ctx?.state !== "running") {
      return "locked";
    }

    return "played";
  };

  const play = (name: SoundName) => {
    const at = now();
    const last = lastPlayed.get(name);
    const ui = isUiSound(name);

    if (
      (last != null && at - last < DEDUPE_MS) ||
      (ui && lastUi != null && at - lastUi < UI_GAP_MS)
    ) {
      if (isDev) {
        // eslint-disable-next-line no-console -- dev-only log of which sounds play.
        console.debug(`[sound] ${name} (dropped)`);
      }

      return;
    }

    lastPlayed.set(name, at);

    if (ui) {
      lastUi = at;
    }

    // A dialog's sound stands for the whole press that opened or closed it.
    if ((name === "open" || name === "close") && pendingPress != null) {
      clearTimeout(pendingPress);
      pendingPress = null;
    }

    let outcome = result();

    if (outcome === "played" && ctx) {
      try {
        const out = masterGain(ctx);
        const startAt = ctx.currentTime + LEAD_S;

        for (const voice of SOUNDS[name]) {
          playVoice(ctx, out, voice, startAt);
        }
      } catch (error) {
        // No audio on this device: the duel plays silently.
        warn(error);
        outcome = "unsupported";
      }
    }

    if (isDev) {
      // eslint-disable-next-line no-console -- dev-only log of which sounds play.
      console.debug(`[sound] ${name} (${outcome})`);
    }
  };

  const playPress = (name: "click" | "toggle") => {
    if (pendingPress != null) {
      clearTimeout(pendingPress);
    }

    // A macrotask: React has committed the press (and run a dialog's mount or
    // unmount effect) by the time it fires.
    pendingPress = setTimeout(() => {
      pendingPress = null;
      play(name);
    }, 0);
  };

  const unlock = async () => {
    if (!createContext) {
      return false;
    }

    try {
      const context = (ctx ??= createContext());
      const resumed = context.resume();
      // One silent sample: the old iOS Safari unlock, harmless elsewhere.
      const silence = context.createBufferSource();

      silence.buffer = context.createBuffer(1, 1, context.sampleRate);
      silence.connect(context.destination);
      silence.start(0);
      await resumed;

      return context.state === "running";
    } catch (error) {
      // No audio on this device: the duel plays silently.
      warn(error);

      return false;
    }
  };

  return { play, playPress, unlock };
}

/** Safari 16.4+ lets a page say what kind of audio it plays. */
function hasAudioSession(
  nav: Navigator,
): nav is Navigator & { audioSession: { type: string } } {
  if (!("audioSession" in nav)) {
    return false;
  }

  const session = nav.audioSession;

  return typeof session === "object" && session !== null && "type" in session;
}

function createBrowserContext(): SoundContext {
  // Ambient: on an iPhone, sounds follow the ring/silent switch and mix with the player's own music.
  if (hasAudioSession(navigator)) {
    navigator.audioSession.type = "ambient";
  }

  const context = new AudioContext();

  // Suspended again (an iPhone call, a sleeping background tab): the next gesture resumes it.
  context.addEventListener("statechange", () => {
    if (context.state !== "running") {
      armUnlock();
    }
  });

  return context;
}

const player = createSoundPlayer({
  createContext:
    typeof AudioContext === "undefined" ? null : createBrowserContext,
  enabled: soundOn,
  hidden: () => document.visibilityState === "hidden",
  now: () => performance.now(),
});

/**
 * Browsers only start audio inside a tap, click or key press, so the first
 * of these on any screen unlocks it (every screen has a Button, so every
 * screen loads this module).
 */
const GESTURES = [
  "pointerdown",
  "pointerup",
  "touchend",
  "click",
  "keydown",
] as const;
let armed = false;

async function unlockOnGesture(speechUnlocked: boolean) {
  if ((await player.unlock()) && speechUnlocked) {
    disarmUnlock();
  }
}

function onGesture(event: Event) {
  void unlockOnGesture(unlockSpeech(event.type));
}

function disarmUnlock() {
  armed = false;

  for (const g of GESTURES) {
    window.removeEventListener(g, onGesture, { capture: true });
  }
}

/** Listens for the gestures that unlock audio and speech, until both run. */
function armUnlock() {
  if (armed) {
    return;
  }

  armed = true;

  for (const g of GESTURES) {
    window.addEventListener(g, onGesture, { capture: true });
  }
}

if (typeof window !== "undefined") {
  armUnlock();
}

export const playSound = (name: SoundName) => player.play(name);
export const playPressSound = (name: "click" | "toggle") =>
  player.playPress(name);

/** The sound button: turning sound on unlocks audio inside the click and beeps, so the player hears it works. */
export function setSoundOn(on: boolean) {
  storeSoundOn(on);

  if (!on) {
    return;
  }

  const beep = async () => {
    if (await player.unlock()) {
      disarmUnlock();
    }

    player.play("count");
  };

  void beep();
}
