import { voiceFor } from "@fluency-arcade/core/features/sound/voices";
import { sayingMaxMs } from "@fluency-arcade/core/features/story/scenes";
import { withoutClarifier } from "@fluency-arcade/core/lib/matching";
import type { LanguageInfo } from "@fluency-arcade/core/packs/types";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { useDeviceVoices } from "@/game/minigames/listening/useDeviceVoices";
import { sayLine, stopSpeech } from "@/game/minigames/listening/useSpokenWord";

import { nextSaid } from "./dailySteps";

/**
 * Says the daily challenge's items with the device's own voice, the best
 * one core's rules pick for the pack's language (as Listening and story
 * mode's): one item, or all of them in order (PLAY ALL), each waiting for
 * the last to be said, or for the longest it could take when the device
 * never says so. `saying` is the id of the item being said, null when
 * quiet; `canSay` is false when no voice on the device speaks the language.
 * A new saying cuts off the one going, PLAY ALL's included; leaving the
 * screen, or opening another over it, stops it. Speech plays even with the sound button off: the player asked for it.
 * Suspends until the device's voices are known.
 */
export function useSayItems(
  items: readonly { id: string; target: string }[],
  target: LanguageInfo,
) {
  const voice = voiceFor(useDeviceVoices(), target.code, target.voices ?? []);
  const [saying, setSaying] = useState<string | null>(null);
  // The latest saying's number; ends of one cut off by a newer one are ignored.
  const current = useRef(0);
  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** Says the item at `index`, then, when `all`, the ones after it. */
  const sayFrom = (index: number, all: boolean) => {
    const item = index < 0 ? undefined : items.at(index);

    if (!item) {
      return;
    }

    const number = current.current + 1;
    const ended = () => {
      if (current.current !== number) {
        return;
      }

      clearTimeout(wait.current);
      const next = nextSaid(index, items.length, all);

      if (next == null) {
        setSaying(null);
      } else {
        sayFrom(next, all);
      }
    };

    current.current = number;
    clearTimeout(wait.current);
    wait.current = setTimeout(ended, sayingMaxMs(item.target));
    setSaying(item.id);
    sayLine(withoutClarifier(item.target), target.code, voice, ended);
  };

  // Leaving the screen, or opening another over it, or the round's end cuts the saying off.
  useFocusEffect(
    useCallback(
      () => () => {
        current.current += 1;
        clearTimeout(wait.current);
        setSaying(null);
        void stopSpeech();
      },
      [],
    ),
  );

  return {
    saying,
    canSay: voice != null,
    sayOne: (id: string) =>
      sayFrom(
        items.findIndex((item) => item.id === id),
        false,
      ),
    sayAll: () => sayFrom(0, true),
  };
}
