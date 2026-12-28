import { SETTING_KEYS } from "@fluency-arcade/core/config/game";

import { storedSetting } from "../../lib/storedSetting.ts";

/**
 * Whether sound effects play, kept in this browser like the chosen language
 * (ADR 0011, 0016). On unless the player turned it off with the sound button.
 */
const soundSetting = storedSetting(
  SETTING_KEYS.sound,
  ["on", "off"] as const,
  "on",
);

export const soundOn = () => soundSetting.read() === "on";
export const useSoundOn = () => soundSetting.useValue() === "on";
export const storeSoundOn = (on: boolean) =>
  soundSetting.set(on ? "on" : "off");
