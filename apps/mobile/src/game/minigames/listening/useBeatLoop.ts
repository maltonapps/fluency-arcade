import { beatLoopRate } from "@fluency-arcade/core/game/minigames/listening/danceOff";
import { type AudioPlayer, createAudioPlayer } from "expo-audio";
import { useEffect } from "react";

import { useSettings } from "@/features/settings/SettingsProvider";
import { warn } from "@/features/sound/sound";

import beat from "../../../../assets/sounds/beat.wav";

let player: AudioPlayer | null = null;

/** The loop's player, made once for the app, the first time it is needed, as the sound effects' are (`sound.ts`); null when the device can't make one. */
function loopPlayer(): AudioPlayer | null {
  if (player) {
    return player;
  }

  try {
    player = createAudioPlayer(beat);
    player.loop = true;
    // Faster like a tape, not stretched: a stretched drum smears.
    player.shouldCorrectPitch = false;
  } catch (error) {
    // No audio on this device: the round plays without its drum.
    warn(error);
  }

  return player;
}

/**
 * Dance-off's drum loop (the web's `useBeatLoop`, #827): the web's one-bar
 * `beat.wav` played on repeat by expo-audio's own looping while a round
 * runs (`on`) and the sound button is on, sped up or slowed to the stage's
 * beat like a tape. No timing code: the note's hops run on the fuse, the
 * loop is the player's. It pauses when `on` drops (while Boom calls, so the
 * call is heard, and between rounds), and carries on from where it stopped.
 * The ready screen has it too, so it is loaded by the first round (#1426).
 */
export function useBeatLoop(on: boolean, fuseMs: number) {
  const soundOn = useSettings().sound === "on";
  const playing = soundOn && on;

  useEffect(() => {
    if (soundOn) {
      loopPlayer()?.setPlaybackRate(beatLoopRate(fuseMs));
    }
  }, [soundOn, fuseMs]);

  useEffect(() => {
    if (!playing) {
      return;
    }

    const loop = loopPlayer();

    loop?.play();

    return () => loop?.pause();
  }, [playing]);
}
