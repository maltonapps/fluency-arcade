import { SETTING_KEYS } from "@fluency-arcade/core/config/game";
import { gameSettingKey } from "@fluency-arcade/core/features/arcade/arcadeGames";
import {
  type LessonsDone,
  lessonsDoneKey,
} from "@fluency-arcade/core/features/lessons/lessonsDone";
import { studyTopicKey } from "@fluency-arcade/core/features/study/studyBoard";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import { listPacks } from "@fluency-arcade/core/packs/index";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  APP_ARCADE_GAMES,
  type AppArcadeGame,
} from "@/game/minigames/mobileMinigames";

import {
  type GameSettings,
  parseSettings,
  type StoredSettings,
  type StoredStrings,
} from "./storedSettings";

/** Where the device keeps each setting; the game settings' keys are the web app's. */
const KEYS = {
  packId: "word-duel:pack",
  difficulty: SETTING_KEYS.difficulty,
  direction: SETTING_KEYS.direction,
  studyDirection: SETTING_KEYS.studyDirection,
  sound: SETTING_KEYS.sound,
  storyDifficulty: SETTING_KEYS.storyDifficulty,
  // The web keeps this in its `wd-level-check` cookie (ADR 0032).
  levelCheck: "word-duel:level-check",
  levelNudges: SETTING_KEYS.levelNudges,
  wordLevel: SETTING_KEYS.wordLevel,
  studyType: SETTING_KEYS.studyType,
  studyBoth: SETTING_KEYS.studyBoth,
  // The app's own: the web has no reminder.
  reminder: "word-duel:reminder",
  // The app's own: the web is online only (ADR 0043).
  offlinePlay: "word-duel:offline-play",
} as const satisfies Record<
  Exclude<keyof StoredSettings, GameSettings>,
  string
>;

/** Where a game keeps its own difficulty: the web's key for it (#823). */
const ownDifficultyKey = (game: AppArcadeGame) =>
  gameSettingKey(SETTING_KEYS.difficulty, game);

type Key = keyof typeof KEYS;

/** Every key's name, read in this order. */
const NAMES = [
  "packId",
  "difficulty",
  "direction",
  "studyDirection",
  "sound",
  "storyDifficulty",
  "levelCheck",
  "levelNudges",
  "wordLevel",
  "studyType",
  "studyBoth",
  "reminder",
  "offlinePlay",
] as const satisfies readonly Key[];

/** Nothing stored: a first launch. */
const NOTHING: StoredStrings = {
  packId: null,
  difficulty: null,
  direction: null,
  studyDirection: null,
  sound: null,
  storyDifficulty: null,
  levelCheck: null,
  levelNudges: null,
  wordLevel: null,
  studyType: null,
  studyBoth: null,
  reminder: null,
  offlinePlay: null,
  ownDifficulty: {
    wordbies: null,
    "typing-race": null,
    listening: null,
    numbers: null,
    "red-pen": null,
    "road-signs": null,
  },
  studyTopic: {},
  lessonsDone: {},
};

/** Every pack's id, whose study TOPIC and word lessons done are read as the app opens. */
const PACK_IDS = listPacks().map((p) => p.id);

/** The remembered settings, read once as the app opens. */
export async function readSettings(): Promise<StoredSettings> {
  try {
    const [values, own, studyTopics, lessons] = await Promise.all([
      Promise.all(NAMES.map((name) => AsyncStorage.getItem(KEYS[name]))),
      Promise.all(
        APP_ARCADE_GAMES.map((game) =>
          AsyncStorage.getItem(ownDifficultyKey(game)),
        ),
      ),
      Promise.all(
        PACK_IDS.map((id) => AsyncStorage.getItem(studyTopicKey(id))),
      ),
      Promise.all(
        PACK_IDS.map((id) => AsyncStorage.getItem(lessonsDoneKey(id))),
      ),
    ]);
    const stored = {
      ...NOTHING,
      ownDifficulty: { ...NOTHING.ownDifficulty },
      studyTopic: { ...NOTHING.studyTopic },
      lessonsDone: { ...NOTHING.lessonsDone },
    };

    NAMES.forEach((name, i) => {
      stored[name] = values[i] ?? null;
    });
    APP_ARCADE_GAMES.forEach((game, i) => {
      stored.ownDifficulty[game] = own[i] ?? null;
    });
    PACK_IDS.forEach((id, i) => {
      stored.studyTopic[id] = studyTopics[i] ?? null;
      stored.lessonsDone[id] = lessons[i] ?? null;
    });

    return parseSettings(stored);
  } catch {
    // Storage can't be read: the app opens as on a first launch.
    return parseSettings(NOTHING);
  }
}

/** Remembers one setting on the device. */
export async function saveSetting(setting: Key, value: string): Promise<void> {
  await save(KEYS[setting], value);
}

/** Remembers a game's own difficulty on the device. */
export async function saveOwnDifficulty(
  game: AppArcadeGame,
  difficulty: Difficulty,
): Promise<void> {
  await save(ownDifficultyKey(game), difficulty);
}

/** Remembers a pack's study TOPIC on the device (#1245). */
export async function saveStudyTopic(
  packId: string,
  topic: Topic | "all",
): Promise<void> {
  await save(studyTopicKey(packId), topic);
}

/** Remembers a pack's word lessons done on the device (#1342). */
export async function saveLessonsDone(
  packId: string,
  done: LessonsDone,
): Promise<void> {
  await save(lessonsDoneKey(packId), JSON.stringify(done));
}

async function save(key: string, value: string) {
  try {
    await AsyncStorage.setItem(key, value);
  } catch {
    // Storage is full or blocked: the setting lasts until the app closes.
  }
}
