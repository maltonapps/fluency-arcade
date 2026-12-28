"use client";

import { ARCADE_GAMES } from "@fluency-arcade/core/features/arcade/arcadeGames";
import { gameHref } from "@fluency-arcade/core/game/gamePaths";
import { useRouter } from "next/navigation";
import { type ComponentProps, useEffect, useEffectEvent } from "react";

import {
  keyOwnedElsewhere,
  numberKey,
} from "@fluency-arcade/web-ui/lib/keys.ts";

import { ArrowNav } from "../../components/ArrowNav";
import { useArcadeVoice } from "./useArcadeVoice";

/**
 * The ARCADE page's list of cards: the arrow keys move between them, Enter
 * opens one, and 1 to 6 open the game with that number, unless its card
 * is dimmed for want of a voice. In the skeleton (`live` false) the number
 * keys do nothing: before the pack is read no card is dimmed yet.
 */
export function ArcadeNav({
  live,
  ...props
}: ComponentProps<"nav"> & { live: boolean }) {
  const router = useRouter();
  const { off } = useArcadeVoice();
  const openFromEffect = useEffectEvent((n: number) => {
    const game = ARCADE_GAMES[n - 1];

    if (!off(game)) {
      router.push(gameHref(game));
    }
  });

  useEffect(() => {
    if (!live) {
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      const n = numberKey(e, ARCADE_GAMES.length);

      if (n === undefined || keyOwnedElsewhere(e)) {
        return;
      }

      e.preventDefault();
      openFromEffect(n);
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [live]);

  return <ArrowNav {...props} />;
}
