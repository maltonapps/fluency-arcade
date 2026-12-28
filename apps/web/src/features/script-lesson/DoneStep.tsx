"use client";

import { SCRIPT_LESSON } from "@fluency-arcade/core/config/game";
import type { AskedScript } from "@fluency-arcade/core/features/level-check/levelCheck";
import { hasChart } from "@fluency-arcade/core/features/script/scriptLesson";
import type {
  LanguageInfo,
  ScriptLetter,
} from "@fluency-arcade/core/packs/types";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRef } from "react";

import {
  Button,
  buttonClass,
} from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { TOPICS_PATH } from "../lessons/topicsPath";
import { ChartStrip } from "./ChartStrip";
import type { ScriptLeave } from "./scriptLeave";
import { useFocusIfLost } from "./useFocusIfLost";

import l from "../level-check/level.module.css";
import s from "./script.module.css";

const DONE = { step: "done" } as const;

/**
 * HANGUL DONE: the whole chart in teal and its letter count, then AGAIN (the
 * first step) or PLAY (leaves as BACK does; LESSONS when the topics screen's
 * tile opened the lesson, #1343). A lesson of characters, with no
 * chart (CHINESE DONE, board zh-A-done, #1045), has its count, tones
 * included, under the heading, over a row of its first characters.
 */
export function DoneStep({
  script,
  letters,
  tones,
  language,
  leave,
  onAgain,
}: {
  script: AskedScript;
  letters: readonly ScriptLetter[];
  tones: number;
  language: LanguageInfo;
  leave: ScriptLeave;
  onAgain: () => void;
}) {
  const t = useTranslations();

  const play = useRef<HTMLAnchorElement>(null);

  useFocusIfLost(play);

  const count = (
    <span className={s.count}>
      {t(`script.${script}.count`, { n: letters.length, tones })}
    </span>
  );

  return (
    <>
      <section className={`${s.panel} ${s.donePanel}`}>
        <h2 className={s.doneHeading}>{t(`script.${script}.done`)}</h2>
        {hasChart(letters) ? (
          <>
            <ChartStrip
              letters={letters}
              state={DONE}
              language={language}
              full
            />
            {count}
          </>
        ) : (
          <>
            {count}
            <ul
              className={s.doneTiles}
              lang={language.code}
              dir={language.dir}
              aria-hidden="true"
            >
              {letters.slice(0, SCRIPT_LESSON.doneSample).map((l) => (
                <li key={l.letter} className={s.doneTile}>
                  {l.letter}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <div className={s.foot}>
        <Button
          variant="outlined"
          className={l.skip}
          onClick={(e) => {
            // The drill's answers sat where this appears: one double-click mustn't also press it.
            if (e.detail > 1) {
              return;
            }

            onAgain();
          }}
        >
          {t("script.again")}
        </Button>
        <Link
          ref={play}
          href={leave}
          className={buttonClass(`${l.go} ${s.link}`, "primary")}
        >
          {leave === TOPICS_PATH ? t("lessons.title") : t("script.play")}
        </Link>
      </div>
    </>
  );
}
