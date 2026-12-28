import type { Premium } from "@fluency-arcade/core/features/premium/premium";
import {
  type PlacedSet,
  setsLeft,
  type Training,
  trainingDone,
  type TrainingToday,
  type TrainingView,
} from "@fluency-arcade/core/features/training/training";
import type { WordLevel } from "@fluency-arcade/core/game/types";

/** A training as the app plays it. */
export type AppTraining = Training<PlacedSet>;
/** What the server says of today's, for the start screen. */
export type AppTrainingView = TrainingView<PlacedSet>;

/**
 * The hub's TRAINING card; null for none, as long as premium isn't known to
 * be on sale (ADR 0040). `today` is undefined until it is read, or offline.
 */
export function trainingCardState(
  premium: Premium | undefined,
  today: TrainingToday | undefined,
): "still" | "done" | "locked" | "ready" | null {
  if (!premium?.onSale) {
    return null;
  }

  if (!today) {
    return "still";
  }

  return today.done ? "done" : today.locked ? "locked" : "ready";
}

/** What `/training` shows. */
type TrainingStep =
  /** The sets still to play; `open` when START plays them, else GET PREMIUM. */
  | { step: "start"; open: boolean; sets: PlacedSet[] }
  | { step: "set"; day: string; set: PlacedSet }
  | { step: "end"; sets: PlacedSet[] };

/**
 * The training's screen: a set while one is being played (`run`, null
 * before START and once it is left), the end once every set is finished, else
 * the start screen.
 */
export function trainingStep(
  view: AppTrainingView,
  run: AppTraining | null,
  level: WordLevel,
): TrainingStep {
  const next = run && setsLeft(run.sets).at(0);

  if (next) {
    return { step: "set", day: run.day, set: next };
  }

  const sets = run?.sets ?? view.kept ?? view.mixes[level];

  return trainingDone(sets)
    ? { step: "end", sets }
    : { step: "start", open: view.open, sets: setsLeft(sets) };
}

/** The training with the words right in its set at `place`. */
export const withResult = (
  { day, sets }: AppTraining,
  place: number,
  right: string[],
): AppTraining => ({
  day,
  sets: sets.map((set) => (set.place === place ? { ...set, right } : set)),
});

/** A training left part way as the start screen shows it: kept, and so open to finish. */
export const leftView = ({ day, sets }: AppTraining): AppTrainingView => ({
  day,
  open: true,
  kept: sets,
  mixes: null,
});
