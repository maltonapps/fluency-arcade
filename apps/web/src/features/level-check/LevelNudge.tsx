"use client";

import type { ArcadeGame } from "@fluency-arcade/core/features/arcade/arcadeGames";
import { levelNudge } from "@fluency-arcade/core/features/level-check/levelNudge";
import { useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";

import { useGameDifficulty } from "@/features/arcade/soloSettings";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { levelNudges } from "./levelNudges";

import s from "./nudge.module.css";

/**
 * TOO EASY? or TOUGH ONE? under a solo game over's result (board
 * Lv59Adjust), in the first games after a level check (#769): each such
 * game over takes one from the count, and offers a move when the game had
 * enough rounds and was easy or tough enough. Moving sets the difficulty of
 * `game`, the one just played (null for a game with none of its own);
 * STAY just closes it. Never changes anything without a tap.
 */
export function LevelNudge({
  game,
  rounds,
  right,
}: {
  game: ArcadeGame | null;
  rounds: number;
  right: number;
}) {
  const t = useTranslations();

  const { value: difficulty, set: setDifficulty } = useGameDifficulty(game);
  const left = Number(levelNudges.useValue());
  // The count and difficulty as this game over opened: the game is judged
  // at the difficulty it was played at, and takes one game from the count once.
  const [opened] = useState({ left, difficulty });
  const [closed, setClosed] = useState(false);
  const headingId = useId();

  useEffect(() => {
    // Setting the same value again (React's second run in development) changes nothing.
    if (opened.left > 0) {
      levelNudges.set(String(opened.left - 1));
    }
  }, [opened]);

  const nudge =
    opened.left > 0 && !closed
      ? levelNudge(rounds, right, opened.difficulty)
      : null;

  if (!nudge) {
    return null;
  }

  const names = {
    difficulty: t(`difficulty.names.${opened.difficulty}`),
    to: t(`difficulty.names.${nudge.to}`),
  };
  const up = nudge.move === "up";

  return (
    <section
      className={`${s.nudge} ${up ? s.up : s.down}`}
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className={s.title}>
        {t(up ? "levelNudge.upTitle" : "levelNudge.downTitle")}
      </h2>
      <p className={s.line}>
        {t(up ? "levelNudge.upLine" : "levelNudge.downLine", {
          ...names,
          right,
          rounds,
        })}
      </p>
      <span className={s.actions}>
        <Button
          variant="primary"
          className={s.move}
          onClick={() => {
            setDifficulty(nudge.to);
            setClosed(true);
          }}
        >
          {t(up ? "levelNudge.moveUp" : "levelNudge.tryLower", names)}
        </Button>
        <Button
          variant="outlined"
          className={s.stay}
          onClick={() => setClosed(true)}
        >
          {t("levelNudge.stay", names)}
        </Button>
      </span>
    </section>
  );
}
