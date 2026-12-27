import {
  isUiSound,
  type SoundName,
} from "@fluency-arcade/core/features/sound/soundBank";
import {
  type AudioPlayer,
  createAudioPlayer,
  setAudioModeAsync,
} from "expo-audio";

import caught from "../../../assets/sounds/caught.wav";
import click from "../../../assets/sounds/click.wav";
import close from "../../../assets/sounds/close.wav";
import comeback from "../../../assets/sounds/comeback.wav";
import count from "../../../assets/sounds/count.wav";
import dailyDone from "../../../assets/sounds/dailyDone.wav";
import ding from "../../../assets/sounds/ding.wav";
import go from "../../../assets/sounds/go.wav";
import groan from "../../../assets/sounds/groan.wav";
import heartBreak from "../../../assets/sounds/heartBreak.wav";
import lose from "../../../assets/sounds/lose.wav";
import miss from "../../../assets/sounds/miss.wav";
import open from "../../../assets/sounds/open.wav";
import paid from "../../../assets/sounds/paid.wav";
import paidX2 from "../../../assets/sounds/paidX2.wav";
import paidX3 from "../../../assets/sounds/paidX3.wav";
import paidX4 from "../../../assets/sounds/paidX4.wav";
import printTick from "../../../assets/sounds/printTick.wav";
import right from "../../../assets/sounds/right.wav";
import rightLate from "../../../assets/sounds/rightLate.wav";
import rightX2 from "../../../assets/sounds/rightX2.wav";
import rightX3 from "../../../assets/sounds/rightX3.wav";
import rightX4 from "../../../assets/sounds/rightX4.wav";
import rumble from "../../../assets/sounds/rumble.wav";
import rushHour from "../../../assets/sounds/rushHour.wav";
import scratch from "../../../assets/sounds/scratch.wav";
import slip from "../../../assets/sounds/slip.wav";
import stageClear from "../../../assets/sounds/stageClear.wav";
import steeper from "../../../assets/sounds/steeper.wav";
import streak from "../../../assets/sounds/streak.wav";
import tick from "../../../assets/sounds/tick.wav";
import toggle from "../../../assets/sounds/toggle.wav";
import voided from "../../../assets/sounds/voided.wav";
import whoosh from "../../../assets/sounds/whoosh.wav";
import win from "../../../assets/sounds/win.wav";
import wordRight1 from "../../../assets/sounds/wordRight1.wav";
import wordRight2 from "../../../assets/sounds/wordRight2.wav";
import wordRight3 from "../../../assets/sounds/wordRight3.wav";
import wordRight4 from "../../../assets/sounds/wordRight4.wav";
import wordRight5 from "../../../assets/sounds/wordRight5.wav";

/*
 * The app's sound effects and UI sounds (ADR 0016): core's note table,
 * rendered to WAV files by `scripts/renderSounds.mts`, each played by its own
 * player so it starts at once. A player takes about 10 ms to make, so none is
 * made as the app starts (#1426): a game's are made on its ready screen
 * (`loadSounds`), any other the first time it plays.
 */

/** Each bundled sound's file. */
const FILES: Record<SoundName, number> = {
  count,
  go,
  right,
  comeback,
  stageClear,
  heartBreak,
  tick,
  win,
  lose,
  dailyDone,
  rightX2,
  rightX3,
  rightX4,
  rightLate,
  miss,
  groan,
  whoosh,
  wordRight1,
  wordRight2,
  wordRight3,
  wordRight4,
  wordRight5,
  slip,
  streak,
  steeper,
  rumble,
  caught,
  scratch,
  ding,
  printTick,
  paid,
  paidX2,
  paidX3,
  paidX4,
  voided,
  rushHour,
  click,
  toggle,
  open,
  close,
};

/** At most one UI sound starts in this window; the rest are dropped, so mashing a button ticks instead of buzzing. */
const UI_GAP_MS = 60;

const players = new Map<SoundName, AudioPlayer>();
let lastUi: number | null = null;

/** Logs a sound that failed, in a development build only. */
export function warn(error: unknown) {
  if (__DEV__) {
    console.warn("[sound]", error);
  }
}

/** Ambient, as on the web: on an iPhone the silent switch mutes the game and the player's own music keeps playing. */
async function startAmbientSession() {
  try {
    await setAudioModeAsync({
      playsInSilentMode: false,
      interruptionMode: "mixWithOthers",
    });
  } catch (error) {
    // The device keeps its default session: sounds still play.
    warn(error);
  }
}

void startAmbientSession();

/** A sound's player, made the first time it is asked for. */
function playerOf(name: SoundName): AudioPlayer {
  const made = players.get(name);

  if (made) {
    return made;
  }

  const player = createAudioPlayer(FILES[name]);

  players.set(name, player);

  return player;
}

/** Makes the players of sounds about to be needed, so none plays late. */
export function loadSounds(names: readonly SoundName[]) {
  try {
    names.forEach(playerOf);
  } catch (error) {
    // No audio on this device: the game plays silently.
    warn(error);
  }
}

async function restart(name: SoundName) {
  try {
    const player = playerOf(name);

    await player.seekTo(0);
    player.play();
  } catch (error) {
    // No audio on this device: the game plays silently.
    warn(error);
  }
}

/** Plays a sound now, whatever the sound button says: `usePlaySound` checks it. */
export function playSound(name: SoundName) {
  if (isUiSound(name)) {
    const at = Date.now();

    if (lastUi != null && at - lastUi < UI_GAP_MS) {
      return;
    }

    lastUi = at;
  }

  void restart(name);
}
