import {
  DEFAULT_DIFFICULTY,
  DEFAULT_DIRECTION,
  DIFFICULTIES,
  DIRECTIONS,
  LEVEL_CHECK,
  STORY_DIFFICULTIES,
  WORD_LEVELS,
} from "@fluency-arcade/core/config/game";
import {
  type LessonsDone,
  parseLessonsDone,
} from "@fluency-arcade/core/features/lessons/lessonsDone";
import {
  difficultyForLevel,
  wordLevelFor,
} from "@fluency-arcade/core/features/level-check/levelCheck";
import type { StoryDifficulty } from "@fluency-arcade/core/features/story/storyRounds";
import {
  STUDY_EXERCISES,
  type StudyExercise,
} from "@fluency-arcade/core/features/study/studyExercises";
import type {
  Difficulty,
  Direction,
  WordLevel,
} from "@fluency-arcade/core/game/types";
import { isPackId } from "@fluency-arcade/core/packs/index";
import { type Topic, TOPICS } from "@fluency-arcade/core/packs/topics";

import {
  APP_ARCADE_GAMES,
  type AppArcadeGame,
} from "../../game/minigames/mobileMinigames.ts";

/** The account the server has said has played, by its id (#1440). */
export type PlayedBy = `played:${string}`;

/** What the device remembers: the language, the game settings, sound, the level check's and the word lessons done, nothing else. */
export interface StoredSettings {
  /** The chosen language pack; null until one is chosen, which shows the language step. */
  packId: string | null;
  difficulty: Difficulty;
  /** Word Strike's direction. */
  direction: Direction;
  /** Study mode's direction, apart from the games' (#780). */
  studyDirection: Direction;
  /** The sound button: whether sound effects and UI sounds play (ADR 0016). */
  sound: "on" | "off";
  /** Story mode's difficulty, the one last picked on a scene page. */
  storyDifficulty: StoryDifficulty;
  /**
   * "done" once this device has finished or skipped the level check (#792,
   * ADR 0032): the first screen never shows it again. Until then, the last
   * account the server said has played, which opens on the hub without asking
   * again (#1440); any other account is still asked about.
   */
  levelCheck: "done" | PlayedBy | null;
  /** How many arcade game overs may still nudge the difficulty after a level check: `LEVEL_CHECK.nudgeGames` at its end, one less each. */
  levelNudges: number;
  /** Each arcade game's own difficulty, once the player has changed it on its ready screen; until then it plays `difficulty`. */
  ownDifficulty: Partial<Record<AppArcadeGame, Difficulty>>;
  /** The word level, where an account's new words in the arcade start (#1247): 1 until the level check sets it. */
  wordLevel: WordLevel;
  /** The study screen's TOPIC in each pack (#1245), by pack id; a pack left out studies ALL. */
  studyTopic: Partial<Record<string, Topic>>;
  /** The word lessons done on this device (#1342), by pack id, whoever is signed in; a pack left out has none. */
  lessonsDone: Partial<Record<string, LessonsDone>>;
  /** The study screen's TYPE (#1094), one for every deck, Flashcards until picked. */
  studyType: StudyExercise;
  /** Whether the study screen's DIRECTION is on BOTH; off, it is `studyDirection`, the last single direction. */
  studyBoth: "one" | "both";
  /** The account page's NOTIFICATIONS: whether the daily reminder is scheduled (#521). Off until turned on, and on sign-out. */
  reminder: "on" | "off";
  /** The accounts, by id, with the account page's OFFLINE PLAY on on this device (#1472). None until turned on; signing out leaves an account in it. */
  offlinePlay: readonly string[];
}

/** The settings kept for each game or each pack apart, under their own keys. */
export type GameSettings = "ownDifficulty" | "studyTopic" | "lessonsDone";

/** The settings as the device keeps them: strings, or null for one never stored. */
export type StoredStrings = Record<
  Exclude<keyof StoredSettings, GameSettings>,
  string | null
> & {
  ownDifficulty: Record<AppArcadeGame, string | null>;
  studyTopic: Partial<Record<string, string | null>>;
  lessonsDone: Partial<Record<string, string | null>>;
};

/** The difficulty a game plays at: its own once set there, else the shared one. */
export const difficultyOf = (
  settings: Pick<StoredSettings, "difficulty" | "ownDifficulty">,
  game: AppArcadeGame,
): Difficulty => settings.ownDifficulty[game] ?? settings.difficulty;

/**
 * The settings once a level check ends on `level`: the shared difficulty and
 * the word level it sets (#1247), and the game over nudges started. Each
 * game's own difficulty is left alone, so a game the player never changed
 * starts on the level found and a game they set keeps its own (#1344).
 */
export function withLevelResult(
  settings: StoredSettings,
  level: number,
): StoredSettings {
  return {
    ...settings,
    difficulty: difficultyForLevel(level),
    wordLevel: wordLevelFor(level),
    levelNudges: LEVEL_CHECK.nudgeGames,
  };
}

const isPlayedBy = (value: string | null): value is PlayedBy =>
  value != null && /^played:./.test(value);

/** The nudge counts the device can hold, "0" to "5". */
const NUDGE_COUNTS = Array.from(
  { length: LEVEL_CHECK.nudgeGames + 1 },
  (_, n) => n,
);

/**
 * The settings as stored, each value checked: a pack that is unknown asks
 * for the language again, and any other unknown
 * value is a first launch's (Normal, base → target, study mode's target →
 * base, sound on, Easy,
 * no level check had and no nudges left, word level 1, ALL, Flashcards on
 * one direction, no daily reminder, OFFLINE PLAY on for no account).
 * `null` is a value never stored.
 */
export function parseSettings(stored: StoredStrings): StoredSettings {
  const ownDifficulty: StoredSettings["ownDifficulty"] = {};
  const studyTopic: StoredSettings["studyTopic"] = {};
  const lessonsDone: StoredSettings["lessonsDone"] = {};

  for (const game of APP_ARCADE_GAMES) {
    const own = DIFFICULTIES.find((d) => d === stored.ownDifficulty[game]);

    if (own != null) {
      ownDifficulty[game] = own;
    }
  }

  for (const [packId, kept] of Object.entries(stored.studyTopic)) {
    const topic = TOPICS.find((t) => t === kept);

    if (topic) {
      studyTopic[packId] = topic;
    }
  }

  for (const [packId, kept] of Object.entries(stored.lessonsDone)) {
    if (kept != null) {
      lessonsDone[packId] = parseLessonsDone(kept);
    }
  }

  return {
    packId: isPackId(stored.packId) ? stored.packId : null,
    difficulty:
      DIFFICULTIES.find((d) => d === stored.difficulty) ?? DEFAULT_DIFFICULTY,
    direction:
      DIRECTIONS.find((d) => d === stored.direction) ?? DEFAULT_DIRECTION,
    // The web's first visit: target → base, the target word on the front.
    studyDirection:
      DIRECTIONS.find((d) => d === stored.studyDirection) ?? "toBase",
    // On unless the player turned it off.
    sound: stored.sound === "off" ? "off" : "on",
    storyDifficulty:
      STORY_DIFFICULTIES.find((d) => d === stored.storyDifficulty) ?? "easy",
    levelCheck:
      stored.levelCheck === "done" || isPlayedBy(stored.levelCheck)
        ? stored.levelCheck
        : null,
    levelNudges:
      NUDGE_COUNTS.find((n) => String(n) === stored.levelNudges) ?? 0,
    ownDifficulty,
    wordLevel: WORD_LEVELS.find((l) => String(l) === stored.wordLevel) ?? 1,
    studyTopic,
    lessonsDone,
    studyType:
      STUDY_EXERCISES.find((e) => e === stored.studyType) ?? "flashcards",
    studyBoth: stored.studyBoth === "both" ? "both" : "one",
    reminder: stored.reminder === "on" ? "on" : "off",
    offlinePlay: stored.offlinePlay?.split(",").filter(Boolean) ?? [],
  };
}
