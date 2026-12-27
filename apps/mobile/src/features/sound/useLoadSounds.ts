import type { SoundName } from "@fluency-arcade/core/features/sound/soundBank";
import { useEffect } from "react";

import { useSettings } from "@/features/settings/SettingsProvider";

import { loadSounds } from "./sound";

/**
 * Loads a game's sounds as its ready screen opens, so none plays late
 * (#1426), or once sound is turned on. `names` is one of core's lists, the
 * same array each render.
 */
export function useLoadSounds(names: readonly SoundName[]) {
  const on = useSettings().sound === "on";

  useEffect(() => {
    if (on) {
      loadSounds(names);
    }
  }, [on, names]);
}
