import { voiceFor } from "@fluency-arcade/core/features/sound/voices";
import { getAvailableVoicesAsync } from "expo-speech";
import { use } from "react";

import { type DeviceVoice, toVoiceLike } from "./deviceVoice";

async function readVoices(): Promise<DeviceVoice[]> {
  try {
    return (await getAvailableVoicesAsync()).map(toVoiceLike);
  } catch {
    // The device can't list its voices: none speaks, so Listening has no card.
    return [];
  }
}

/** The device's own Apple or Google voices, asked once as the app opens. */
const voices = readVoices();

/** The device's voices are known before anything that needs one shows; a browser's may come later. */
export const VOICES_COME_LATE = false;

/** The device's voices; suspends until they are known. */
export function useDeviceVoices(): readonly DeviceVoice[] {
  return use(voices);
}

/** Whether a voice on the device speaks this language, which Listening needs; suspends until the voices are known. */
export function useSpeaks(code: string): boolean {
  return voiceFor(useDeviceVoices(), code) != null;
}
