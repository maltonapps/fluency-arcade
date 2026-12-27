/**
 * Which sounds a Wordbies run plays (ADR 0016): a change in what the run
 * shows becomes the sounds for it. Pure, so it can be tested in Node.
 */
import { gameOverSound } from "../duel/gameSave.ts";
import { comboStep } from "../sound/comboPitch.ts";
import {
  RIGHT_STEPS,
  type SoundName,
  WORDBIES_SOUND_NAMES,
} from "../sound/soundBank.ts";
import type { WordbiesState } from "./wordbies.ts";
import { closeAt } from "./wordbiesDanger.ts";
import { knockoutPoints } from "./wordbiesHints.ts";

/** Every sound a run can play (`wordbiesSounds`), for an app that loads a game's sounds ahead. */
export const WORDBIES_RUN_SOUNDS: readonly SoundName[] = [
  "count",
  "go",
  "right",
  ...WORDBIES_SOUND_NAMES,
  "heartBreak",
  "stageClear",
  "win",
  "lose",
];

/** A knockout's coin: a +0 one's duller coin, or a step higher for each knockout of the combo, staying on the top step. */
function knockoutSound(state: WordbiesState): SoundName | null {
  const knockout = state.fallen.at(-1);

  // A wrong pick's buzz and heart break play for it instead (#977).
  if (!knockout || knockout.wrong) {
    return null;
  }

  if (knockoutPoints(knockout.wordbie, knockout.at) === 0) {
    return "rightLate";
  }

  return comboStep(RIGHT_STEPS, state.combo);
}

/** Whether a Wordbie walking in both views got close to Stik between them; a pause moves both its start and the clock on, so it never counts. */
function gotClose(prev: WordbiesState, next: WordbiesState): boolean {
  return next.walking.some((w) => {
    const before = prev.walking.find((p) => p.id === w.id);

    return (
      before != null &&
      !closeAt(before, prev.clockAt) &&
      closeAt(w, next.clockAt)
    );
  });
}

/** How the run ended, for its last sound; null until game over, and while a new best is being saved. */
const overSound = (state: WordbiesState) =>
  state.phase === "gameOver" ? gameOverSound(state) : null;

/**
 * The sounds to play now that the run shows `next` instead of `prev`: the
 * countdown, a coin on every knockout (`knockoutSound`), a buzz on a wrong
 * answer, a groan as a Wordbie gets close to Stik, the heart break when one
 * reaches him, stage clear as a wave's band shows, and win (a new best) or
 * lose at game over. A first view (`prev` null) plays nothing.
 */
export function wordbiesSounds(
  prev: WordbiesState | null,
  next: WordbiesState,
): SoundName[] {
  if (!prev) {
    return [];
  }

  const sounds: SoundName[] = [];

  if (
    next.phase === "countdown" &&
    (prev.phase !== "countdown" || prev.count !== next.count)
  ) {
    sounds.push(next.count > 0 ? "count" : "go");
  }

  // A knockout stays in `fallen` while its frames play: only a new one is an event.
  const knockedOut = next.fallen.some(
    (f) => !prev.fallen.some((p) => p.wordbie.id === f.wordbie.id),
  );
  const knockout = knockedOut ? knockoutSound(next) : null;

  if (knockout) {
    sounds.push(knockout);
  }

  if (next.wrongKey > prev.wrongKey) {
    sounds.push("miss");
  }

  if (gotClose(prev, next)) {
    sounds.push("groan");
  }

  if (next.hurtKey > prev.hurtKey) {
    sounds.push("heartBreak");
  }

  if (next.wave > prev.wave) {
    sounds.push("stageClear");
  }

  const result = overSound(next);

  if (result && result !== overSound(prev)) {
    sounds.push(result);
  }

  return sounds;
}
