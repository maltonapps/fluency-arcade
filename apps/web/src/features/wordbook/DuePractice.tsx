"use client";

import { PRACTICE_MIN_MISSED } from "@fluency-arcade/core/config/game";
import { dueHandOff } from "@fluency-arcade/core/features/study/studyOptions";
import {
  askableIn,
  type DueNow,
  duePractice,
  practiceMinutes,
} from "@fluency-arcade/core/features/wordbook/dueToday";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { Button } from "../../components/ui/Button";
import { studyBoth } from "../study/studyChoices";
import { studyDirection } from "../study/studyDirection";
import { useBook } from "./useBook";
import { playIcon } from "./WordbookIcons";

import b from "./boards.module.css";
import w from "./wordbook.module.css";

/** Where PRACTISE goes while its numbers load, its size. */
export function DueBlock() {
  return <span className={`${b.block} ${b.dueBlock}`} />;
}

/**
 * DUE TODAY: PRACTISE N DUE opens study mode's DUE deck with its exercise
 * list open (`/study/session?deck=due`, #786) in the direction counted here, with about how long every DUE item takes (#1329) and the
 * due tomorrow count under it. Its count is what a practice duel over the
 * DUE items (`duePractice`) could ask. Under `PRACTICE_MIN_MISSED` items it can ask, it is a disabled
 * block with the counts; its accessible name says why.
 */
export function DuePractice({
  due,
  answerMs,
}: {
  /** Null while the matches load. */
  due: DueNow | null;
  /** The account's average answer time. */
  answerMs: number;
}) {
  const t = useTranslations();
  const { pack } = useBook();
  const id = useId();

  return (
    <div role="group" aria-labelledby={id} className={b.due}>
      <h3 id={id} className={`${b.caption} ${b.partTitle}`}>
        {t("wordbook.focus.dueTitle")}
      </h3>
      {due ? (
        <Practise
          due={due}
          pick={duePractice(due.items, (kind, ids) =>
            askableIn(pack, kind, ids),
          )}
          answerMs={answerMs}
        />
      ) : (
        <DueBlock />
      )}
    </div>
  );
}

function Practise({
  due,
  pick,
  answerMs,
}: {
  due: DueNow;
  pick: ReturnType<typeof duePractice>;
  answerMs: number;
}) {
  const t = useTranslations();
  const n = pick.itemIds.length;
  const { tomorrow } = due;

  if (n < PRACTICE_MIN_MISSED) {
    const values = { n, need: PRACTICE_MIN_MISSED, tomorrow };

    return (
      <Button
        className={b.dueOff}
        disabled
        aria-label={t("wordbook.focus.dueOffAria", values)}
      >
        <span className={b.practiseText}>
          <span className={b.practiseName}>{t("wordbook.focus.practise")}</span>
          <span className={b.dueOffLine}>
            {t("wordbook.focus.dueOff", values)}
          </span>
        </span>
      </Button>
    );
  }

  // For the count the button shows, everything due, not one session's items (#1329).
  const min = practiceMinutes(due.count, answerMs);

  return (
    <Link
      href="/study/session?deck=due"
      onNavigate={() => {
        // DUE's deck in study mode opens on BOTH, a drill in the way counted here.
        const handOff = dueHandOff(pick.kind);

        if (handOff.direction) {
          studyDirection.set(handOff.direction);
        }

        studyBoth.set(handOff.both);
      }}
      className={`${w.gold} ${b.practise}`}
      aria-label={t("wordbook.focus.practiseDueAria", {
        n: due.count,
        min,
        tomorrow,
      })}
    >
      {playIcon}
      <span className={b.practiseText}>
        <span className={b.practiseName}>
          {t("wordbook.focus.practiseDue", { n: due.count })}
        </span>
        <span className={b.practiseMeta}>
          {t("wordbook.focus.dueMeta", { min, tomorrow })}
        </span>
      </span>
    </Link>
  );
}
