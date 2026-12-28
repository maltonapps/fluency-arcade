"use client";

import { premiumHref } from "@fluency-arcade/core/features/premium/premiumBack";
import type { TrainingCard } from "@fluency-arcade/core/features/training/trainingCards";
import { trainingSetName } from "@fluency-arcade/core/features/training/trainingSetName";
import { modeName } from "@fluency-arcade/core/game/modeName";
import type { WordLevel } from "@fluency-arcade/core/game/types";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import {
  Button,
  buttonClass,
} from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { useMenuScreen } from "../../components/MenuScreen";
import { useWordLevel } from "../arcade/arcadeBook";
import { useTrainingRun } from "./TrainingRun";

import s from "./training.module.css";

/** The sets still to play as the start screen shows them, and about how long they take. */
export type TrainingDeal = { cards: TrainingCard[]; minutes: number };

/** Today's training before START (round 80, boards training-start-*): a card for each set, about how long they take, and START, or GET PREMIUM for a free player. */
export function TrainingStart({
  open,
  deals,
}: {
  /** Whether START plays it. */
  open: boolean;
  /** By word level, which this browser keeps: they differ in NEW WORDS. */
  deals: Record<WordLevel, TrainingDeal>;
}) {
  const t = useTranslations();
  const { pack } = useMenuScreen();
  const { start, starting, failed } = useTrainingRun();
  const { cards, minutes } = deals[useWordLevel()];

  if (cards.length === 0) {
    return (
      <main className={s.page}>
        <p className={s.nothing}>{t("study.board.nothing")}</p>
      </main>
    );
  }

  return (
    <main className={s.page}>
      <ul className={s.cards}>
        {cards.map(({ reason, game, words, more }, i) => (
          <li key={i} className={`${s.card} ${s[reason.kind]}`}>
            <h2 className={s.cardName}>{trainingSetName(reason, pack, t)}</h2>
            <p className={s.cardWords}>
              {words.map((word, w) => (
                <LangSpan key={w} t={word} />
              ))}
              {more > 0 && <span className={s.more}>+{more}</span>}
            </p>
            <p className={s.cardGame}>{modeName(t, game)}</p>
          </li>
        ))}
      </ul>
      <div className={s.foot}>
        <p className={s.minutes} role={failed ? "alert" : undefined}>
          {failed
            ? t("study.loadFailed")
            : t("study.board.minutes", { min: minutes })}
        </p>
        {open ? (
          <Button
            variant="primary"
            size="menu"
            className={s.go}
            aria-disabled={starting}
            onClick={() => {
              if (!starting) {
                start();
              }
            }}
          >
            {t("start")}
          </Button>
        ) : (
          <Link
            href={premiumHref("/training")}
            className={buttonClass(s.go, "primary", "menu")}
          >
            {t("premium.getPremium")}
          </Link>
        )}
      </div>
    </main>
  );
}
