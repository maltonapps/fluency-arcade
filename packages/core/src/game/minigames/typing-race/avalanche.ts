/**
 * Avalanche run's gap (#828): Typing race's look, where a snow wave chases
 * Stik down the mountain. Worked out from the run so far and a time on
 * Typing race's clock, with no loop of its own. Plain arithmetic, so it runs
 * on Hermes too.
 */
import { AVALANCHE } from "../../../config/game.ts";
import type { Difficulty } from "../../types.ts";
import type { RaceState } from "./race.ts";
import { wordMarks } from "./raceWord.ts";

/** Where the chase stands at a moment of the run. */
export interface Avalanche {
  /** Stik's lead over the wave: 1 is the most he can have, 0 is caught. */
  lead: number;
  /** When it caught him, which ends the run, on the run's clock; null while it hasn't. */
  caughtAt: number | null;
  /** The checkpoints passed: 0, then one more every 20 s. */
  checkpoint: number;
}

const PER_MINUTE = 60_000;

/** The chase as it runs: Stik's lead in words, and when the wave caught him. */
interface Chase {
  lead: number;
  caughtAt: number | null;
}

/** The wave gains on Stik for `ms` from `from`, `gain` words a millisecond; once it reaches him he stays caught. */
function close(chase: Chase, gain: number, from: number, ms: number): Chase {
  if (chase.caughtAt != null) {
    return chase;
  }

  const reach = chase.lead / gain;

  return reach > ms
    ? { ...chase, lead: chase.lead - gain * ms }
    : { lead: 0, caughtAt: from + reach };
}

/** The checkpoints passed `ms` after GO. */
const checkpointAt = (ms: number) =>
  Math.max(0, Math.floor(ms / AVALANCHE.checkpointEveryMs));

/**
 * The wave gains on Stik from `from` to `to`, at `pace` raised by each
 * checkpoint passed, taken a stretch between checkpoints at a time.
 */
function chaseTo(
  chase: Chase,
  pace: number,
  startedAt: number,
  from: number,
  to: number,
): Chase {
  const checkpoint = checkpointAt(from - startedAt);
  const next = startedAt + (checkpoint + 1) * AVALANCHE.checkpointEveryMs;
  const end = Math.min(to, next);
  const gain = (pace * (1 + AVALANCHE.paceRise * checkpoint)) / PER_MINUTE;
  const closed = close(chase, gain, from, end - from);

  return end < to ? chaseTo(closed, pace, startedAt, end, to) : closed;
}

/**
 * The run's chase at `at`: the wave gains `pace` words a minute, and each
 * word typed right pulls Stik a word ahead, until the wave catches him.
 */
export function avalancheAt(
  race: Pick<RaceState, "startedAt" | "counted">,
  pace: number,
  at: number,
): Avalanche {
  const { startedAt } = race;
  let chase: Chase = { lead: AVALANCHE.maxLead, caughtAt: null };
  let t = startedAt;

  for (const word of race.counted) {
    if (word.endedAt > at) {
      break;
    }

    chase = chaseTo(chase, pace, startedAt, t, word.endedAt);
    t = word.endedAt;

    if (word.right && chase.caughtAt == null) {
      chase.lead = Math.min(AVALANCHE.maxLead, chase.lead + 1);
    }
  }

  chase = chaseTo(chase, pace, startedAt, t, at);

  return {
    ...chase,
    lead: chase.lead / AVALANCHE.maxLead,
    checkpoint: checkpointAt(at - startedAt),
  };
}

/**
 * The wave's starting pace in WPM: a share of the account's best for the pack
 * by difficulty, or for a guest or a first run (no best, or a best of 0) a set
 * pace by difficulty.
 */
export const avalanchePace = (
  best: number | null,
  difficulty: Difficulty,
): number =>
  best ? best * AVALANCHE.bestShare[difficulty] : AVALANCHE.setPace[difficulty];

/**
 * A run's chase at `at`, at its own pace: the one place the controller (which
 * ends the run on a catch) and the scene (which shows it) both read it from.
 */
export const runChase = (
  race: Pick<RaceState, "startedAt" | "counted" | "bestAtStart">,
  difficulty: Difficulty,
  at: number,
): Avalanche =>
  avalancheAt(race, avalanchePace(race.bestAtStart, difficulty), at);

/**
 * The lead meter's lit pips (#940): Stik's lead in words, rounded up, so the
 * last pip goes out as the wave reaches him. The tiny allowance keeps a lead
 * of exactly two words at two pips despite floating-point error.
 */
export const leadPips = (chase: Pick<Avalanche, "lead">): number =>
  Math.max(0, Math.ceil(chase.lead * AVALANCHE.maxLead - 1e-9));

/** The snow is close: `AVALANCHE.dangerPips` words behind or fewer, and it hasn't caught him yet. */
export const inDanger = (chase: Pick<Avalanche, "lead" | "caughtAt">) =>
  chase.caughtAt == null && leadPips(chase) <= AVALANCHE.dangerPips;

/** The words typed right in a row up to the last one counted; 0 after a wrong one. */
export const streakOf = (counted: readonly { right: boolean }[]): number =>
  counted.length - 1 - counted.findLastIndex((c) => !c.right);

/** Stik's pose on the sledge, a tag of the sprite sheet. */
export type SledPose = "ride" | "cheer" | "stumble" | "tumble" | "dusted";

/**
 * Stik's pose at `at`: tumbling once the wave has caught him; stumbling over
 * a wrong letter or just after a wrong word; arms up just after a word typed
 * right; otherwise riding. ("dusted" is game over's, beside the wave.)
 */
export function sledPose(
  race: Pick<RaceState, "done" | "counted" | "words" | "typed" | "composing">,
  caughtAt: number | null,
  at: number,
): SledPose {
  if (caughtAt != null && at >= caughtAt) {
    return "tumble";
  }

  const shown = race.words.at(race.done.length)?.text ?? "";
  const slip = wordMarks(shown, race.typed, race.composing).some(
    (c) => c.mark === "wrong" || c.mark === "extra",
  );
  const last = race.counted.at(-1);
  const recent = last != null && at - last.endedAt < AVALANCHE.poseMs;

  if (slip || (recent && !last.right)) {
    return "stumble";
  }

  return recent ? "cheer" : "ride";
}
