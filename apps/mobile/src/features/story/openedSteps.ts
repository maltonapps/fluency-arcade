/** A scene's steps that show a tick once opened: LISTEN and WORDS. */
export type SceneStep = "listen" | "words";

/** Scenes share their ids across packs, so a step's key names the pack. */
const stepKey = (packId: string, sceneId: string, step: SceneStep) =>
  `${packId}:${sceneId}:${step}`;

/** Whether the pack's scene's step is among those opened. */
export const isOpened = (
  opened: readonly string[],
  packId: string,
  sceneId: string,
  step: SceneStep,
): boolean => opened.includes(stepKey(packId, sceneId, step));

/** The steps opened with one more; the same array when it was opened before. */
export const withOpened = (
  opened: readonly string[],
  packId: string,
  sceneId: string,
  step: SceneStep,
): readonly string[] =>
  isOpened(opened, packId, sceneId, step)
    ? opened
    : [...opened, stepKey(packId, sceneId, step)];
