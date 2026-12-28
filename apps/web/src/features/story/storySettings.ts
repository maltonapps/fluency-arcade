import {
  SETTING_KEYS,
  STORY_DIFFICULTIES,
} from "@fluency-arcade/core/config/game";
import { useSyncExternalStore } from "react";

import { storedSetting } from "@fluency-arcade/web-ui/lib/storedSetting.ts";

/** The difficulty a scene's PLAY THE SCENE starts on: the one last picked in this browser, else Easy (ADR 0011). */
export const storyDifficulty = storedSetting(
  SETTING_KEYS.storyDifficulty,
  STORY_DIFFICULTIES,
  "easy",
);

/** A scene's steps that show a tick once opened: LISTEN and WORDS. */
export type SceneStep = "listen" | "words";

/** The steps opened this browser session, as "pack:scene:step" words in session storage (#594: nothing about them is kept). */
const KEY = "word-duel:story-steps";

const listeners = new Set<() => void>();

/*
 * Hand-written: `storedSetting` keeps one of a few values in local storage,
 * across visits, and a step's tick lasts only this browser session.
 */
function readSeen(): string {
  try {
    return window.sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

const subscribe = (onChange: () => void) => {
  listeners.add(onChange);

  return () => {
    listeners.delete(onChange);
  };
};

/** The word a step is kept as: scenes share their ids across packs, so it names the pack. */
const stepWord = (packId: string, sceneId: string, step: SceneStep) =>
  `${packId}:${sceneId}:${step}`;

/** Marks a pack's scene's step as opened this session. */
export function markStep(packId: string, sceneId: string, step: SceneStep) {
  const seen = readSeen().split(" ").filter(Boolean);
  const word = stepWord(packId, sceneId, step);

  if (seen.includes(word)) {
    return;
  }

  try {
    window.sessionStorage.setItem(KEY, [...seen, word].join(" "));
  } catch {
    // Blocked storage: the step shows no tick, which is all it costs.
  }

  for (const l of listeners) {
    l();
  }
}

const none = () => "";

/** Whether a pack's scene's step was opened this session; false on the server and while hydrating. */
export const useStepSeen = (
  packId: string,
  sceneId: string,
  step: SceneStep,
): boolean =>
  useSyncExternalStore(subscribe, readSeen, none)
    .split(" ")
    .includes(stepWord(packId, sceneId, step));
