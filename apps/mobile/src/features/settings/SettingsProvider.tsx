import { withLessonDone } from "@fluency-arcade/core/features/lessons/lessonsDone";
import type { StoryDifficulty } from "@fluency-arcade/core/features/story/storyRounds";
import type { StudyExercise } from "@fluency-arcade/core/features/study/studyExercises";
import type { Difficulty, Direction } from "@fluency-arcade/core/game/types";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import { createContext, type ReactNode, use, useState } from "react";

import type { AppArcadeGame } from "@/game/minigames/mobileMinigames";

import {
  saveLessonsDone,
  saveOwnDifficulty,
  saveSetting,
  saveStudyTopic,
} from "./deviceSettings";
import {
  difficultyOf,
  type GameSettings,
  type PlayedBy,
  type StoredSettings,
  withLevelResult,
} from "./storedSettings";

interface Settings extends StoredSettings {
  choosePack: (packId: string) => void;
  /** Sets the shared difficulty, from study mode's NEW WORDS deck; a game with its own keeps it. */
  setDifficulty: (difficulty: Difficulty) => void;
  /** The difficulty `game` plays at: its own, else the shared one. */
  difficultyFor: (game: AppArcadeGame) => Difficulty;
  /** Sets `game`'s own difficulty, from the chip on its ready screen. */
  setGameDifficulty: (game: AppArcadeGame, difficulty: Difficulty) => void;
  setDirection: (direction: Direction) => void;
  setStudyDirection: (direction: Direction) => void;
  /** Sets the study screen's TYPE, and whether DIRECTION is on BOTH. */
  setStudyType: (type: StudyExercise) => void;
  setStudyBoth: (both: "one" | "both") => void;
  /** Sets the study screen's TOPIC in a pack (#1245). */
  setStudyTopic: (packId: string, topic: Topic | "all") => void;
  /** Counts a pack's topic's word lesson `n` (from 1) as done (#1342). */
  finishLesson: (packId: string, topic: Topic, n: number) => void;
  setSoundOn: (on: boolean) => void;
  setStoryDifficulty: (difficulty: StoryDifficulty) => void;
  /**
   * The level check's result (START PLAYING), by the level found: sets the
   * shared difficulty and the word level (#1247), and starts the game over
   * nudges (`withLevelResult`). An arcade game whose difficulty the player
   * never changed starts on the level found; one they set keeps its own
   * (#1344).
   */
  setLevelResult: (level: number) => void;
  /**
   * SKIP (null) or the end of the level check: remembers this device has had
   * it and, with a level, sets it as `setLevelResult` does.
   */
  finishLevelCheck: (level: number | null) => void;
  /** Remembers the account the server has said has played (#1440). */
  keepPlayed: (account: PlayedBy) => void;
  /** The game over nudges left, as one game over takes one. */
  setLevelNudges: (left: number) => void;
  /** Turns the daily reminder on (once permission is granted) or off. */
  setReminderOn: (on: boolean) => void;
  /** Remembers OFFLINE PLAY on or off for one account (#1472). */
  setOfflinePlay: (accountId: string, on: boolean) => void;
}

const SettingsContext = createContext<Settings | null>(null);

interface ProviderProps {
  /** The device's read (`readSettings`), made by the app's frame as it mounts; the provider suspends until it has arrived. */
  stored: Promise<StoredSettings>;
  children: ReactNode;
}

/** The player's settings for every screen, remembered on the device as they change. */
export function SettingsProvider({ stored, children }: ProviderProps) {
  const [settings, setSettings] = useState(use(stored));

  /** Changes one setting on every screen, and remembers it. */
  const set = <K extends Exclude<keyof StoredSettings, GameSettings>>(
    setting: K,
    value: NonNullable<StoredSettings[K]>,
  ) => {
    setSettings((s) => ({ ...s, [setting]: value }));
    void saveSetting(setting, String(value));
  };

  const setLevelResult = (level: number) => {
    const result = withLevelResult(settings, level);

    set("difficulty", result.difficulty);
    set("wordLevel", result.wordLevel);
    set("levelNudges", result.levelNudges);
  };

  return (
    <SettingsContext
      value={{
        ...settings,
        choosePack: (packId) => set("packId", packId),
        setDifficulty: (difficulty) => set("difficulty", difficulty),
        difficultyFor: (game) => difficultyOf(settings, game),
        setGameDifficulty: (game, difficulty) => {
          setSettings((s) => ({
            ...s,
            ownDifficulty: { ...s.ownDifficulty, [game]: difficulty },
          }));
          void saveOwnDifficulty(game, difficulty);
        },
        setDirection: (direction) => set("direction", direction),
        setStudyDirection: (direction) => set("studyDirection", direction),
        setStudyType: (type) => set("studyType", type),
        setStudyBoth: (both) => set("studyBoth", both),
        setStudyTopic: (packId, topic) => {
          setSettings((s) => ({
            ...s,
            studyTopic: {
              ...s.studyTopic,
              [packId]: topic === "all" ? undefined : topic,
            },
          }));
          void saveStudyTopic(packId, topic);
        },
        finishLesson: (packId, topic, n) => {
          const done = withLessonDone(
            settings.lessonsDone[packId] ?? {},
            topic,
            n,
          );

          setSettings((s) => ({
            ...s,
            lessonsDone: { ...s.lessonsDone, [packId]: done },
          }));
          void saveLessonsDone(packId, done);
        },
        setSoundOn: (on) => set("sound", on ? "on" : "off"),
        setStoryDifficulty: (difficulty) => set("storyDifficulty", difficulty),
        setLevelResult,
        finishLevelCheck: (level) => {
          if (level !== null) {
            setLevelResult(level);
          }

          set("levelCheck", "done");
        },
        keepPlayed: (account) => set("levelCheck", account),
        setLevelNudges: (left) => set("levelNudges", left),
        setReminderOn: (on) => set("reminder", on ? "on" : "off"),
        setOfflinePlay: (accountId, on) => {
          const others = settings.offlinePlay.filter((id) => id !== accountId);

          set("offlinePlay", on ? [...others, accountId] : others);
        },
      }}
    >
      {children}
    </SettingsContext>
  );
}

export function useSettings(): Settings {
  const settings = use(SettingsContext);

  if (!settings) {
    throw new Error("useSettings needs a SettingsProvider above it");
  }

  return settings;
}
