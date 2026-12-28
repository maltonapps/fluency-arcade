import { beatLoopRate } from "@fluency-arcade/core/game/minigames/listening/danceOff";
import { useEffect, useRef, useState } from "react";

import { useSoundOn } from "@fluency-arcade/web-ui/features/sound/soundSetting.ts";

/** Starts the loop; a refusal leaves the round to run without its beat. */
async function startLoop(audio: HTMLAudioElement) {
  try {
    await audio.play();
  } catch {
    // The browser won't play before the player's first press, or the file
    // didn't load: the round goes on without its beat.
  }
}

/**
 * Dance-off's drum loop (#827) on the `<audio>` element given `ref`: one
 * short file played on repeat with the browser's own looping while a round
 * runs (`on`) and sound is on, sped up or slowed to the stage's beat. No
 * timing code: the note's hops are CSS, the loop is the browser's. It pauses
 * while Boom calls (`setCalling`), so the call is heard, and carries on from
 * where it stopped: pausing works on every browser, where an iPhone ignores
 * an element's volume.
 */
export function useBeatLoop(on: boolean, fuseMs: number) {
  const ref = useRef<HTMLAudioElement>(null);
  const [calling, setCalling] = useState(false);
  const playing = useSoundOn() && on && !calling;

  useEffect(() => {
    const audio = ref.current;

    if (!audio || !playing) {
      return;
    }

    void startLoop(audio);

    return () => audio.pause();
  }, [playing]);

  useEffect(() => {
    const audio = ref.current;

    if (audio) {
      // Faster like a tape, not stretched: a stretched drum smears.
      audio.preservesPitch = false;
      audio.playbackRate = beatLoopRate(fuseMs);
    }
  }, [fuseMs]);

  return { ref, setCalling };
}
