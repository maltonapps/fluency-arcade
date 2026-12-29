import { voiceFor } from "@fluency-arcade/core/features/sound/voices";
import { useSyncExternalStore } from "react";

import { type DeviceVoice, toVoiceLike } from "./deviceVoice";

/** The browser's speech; undefined in one without any. */
const speech = (globalThis as { speechSynthesis?: SpeechSynthesis })
  .speechSynthesis;

const readVoices = (): DeviceVoice[] =>
  (speech?.getVoices() ?? []).map(({ voiceURI, name, lang }) =>
    toVoiceLike({ identifier: voiceURI, name, language: lang }),
  );

/** The browser's voices so far. Asking as the app opens has the browser fetch them. */
let voices = readVoices();

speech?.addEventListener("voiceschanged", () => {
  voices = readVoices();
});

function subscribe(onChange: () => void) {
  speech?.addEventListener("voiceschanged", onChange);

  return () => speech?.removeEventListener("voiceschanged", onChange);
}

/** A browser lists its voices when it likes, and never says that it has none: until it does the app has none, and nothing waits. */
export const VOICES_COME_LATE = true;

/** The browser's voices so far, none until it lists them. */
export function useDeviceVoices(): readonly DeviceVoice[] {
  return useSyncExternalStore(
    subscribe,
    () => voices,
    () => voices,
  );
}

/** Whether a voice of the browser's speaks this language, as far as it has listed them. */
export function useSpeaks(code: string): boolean {
  return voiceFor(useDeviceVoices(), code) != null;
}
