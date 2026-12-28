"use client";

import { enterGame, enterHub } from "@/features/language/server/packChoice";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import type { PlayProps } from "@fluency-arcade/web-ui/features/learn/learnSite.ts";

/**
 * A language page's PLAY: chooses its pack, as the language step does
 * (ADR 0011), and opens the hub, or on a language game page that `game`'s
 * ready screen. A form, so a press before hydration still goes through.
 * The page's only client code.
 */
export function LearnPlay({ packId, game, className, children }: PlayProps) {
  const action = game
    ? enterGame.bind(null, packId, game)
    : enterHub.bind(null, packId);

  return (
    <form action={action}>
      <Button type="submit" className={className}>
        {children}
      </Button>
    </form>
  );
}
