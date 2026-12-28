"use client";

import type { TrainingSet } from "@fluency-arcade/core/features/training/training";
import type { FirstWords } from "@fluency-arcade/core/features/training/trainingCards";
import { trainingSetName } from "@fluency-arcade/core/features/training/trainingSetName";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRef } from "react";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { buttonClass } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { useMenuScreen } from "../../components/MenuScreen";
import { useFocusIfLost } from "../script-lesson/useFocusIfLost";
import { TrainingBar } from "./TrainingBar";

import s from "./training.module.css";

/** A training with every set finished: its sets, and the trouble words right this time. */
export type FinishedTraining = { sets: TrainingSet[]; atLast: FirstWords };

const rightOf = ({ right }: TrainingSet) => right?.length ?? 0;
const sum = (counts: number[]) => counts.reduce((a, b) => a + b, 0);

/** Today's training done (round 80, boards training-end-*): the total right, a line for each set, RIGHT AT LAST and the way back to the menu. */
export function TrainingEnd({ sets, atLast }: FinishedTraining) {
  const t = useTranslations();
  const { pack } = useMenuScreen();
  const menu = useRef<HTMLAnchorElement>(null);

  // The last answer's control is gone with its set.
  useFocusIfLost(menu);

  return (
    <main className={s.page}>
      <div className={s.board}>
        <div className={s.head}>
          <h2 className={s.doneTitle}>{t("training.done")}</h2>
          <p className={s.total}>
            <b className={s.totalNumber}>{sum(sets.map(rightOf))}</b>{" "}
            {t("training.ofRight", {
              n: sum(sets.map((set) => set.itemIds.length)),
            })}
          </p>
        </div>
        <ul className={s.results}>
          {sets.map((set, i) => (
            <li key={i} className={s.result}>
              <span className={s.resultName}>
                {trainingSetName(set.reason, pack, t)}
              </span>
              <TrainingBar
                className={s.resultBar}
                parts={set.itemIds.map((id) =>
                  set.right?.includes(id) ? "right" : "missed",
                )}
              />
              <span className={s.resultCount} aria-hidden="true">
                {t("study.count", {
                  n: rightOf(set),
                  total: set.itemIds.length,
                })}
              </span>
            </li>
          ))}
        </ul>
        {atLast.words.length > 0 && (
          <div className={s.atLast}>
            <h3 className={s.atLastTitle}>{t("training.rightAtLast")}</h3>
            <ul className={s.atLastWords}>
              {atLast.words.map((word, i) => (
                <li key={i} className={s.atLastWord}>
                  <LangSpan t={word} />
                </li>
              ))}
              {atLast.more > 0 && <li className={s.more}>+{atLast.more}</li>}
            </ul>
          </div>
        )}
      </div>
      <div className={s.foot}>
        <Link
          ref={menu}
          href="/"
          className={buttonClass(s.go, "primary", "menu")}
        >
          {t("backToMenu")}
        </Link>
      </div>
    </main>
  );
}
