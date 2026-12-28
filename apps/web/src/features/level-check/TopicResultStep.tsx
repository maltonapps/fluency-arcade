"use client";

import type { TopicCheckState } from "@fluency-arcade/core/features/level-check/topicCheck";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { QuickRow, ResultRow } from "./BandRows";

import l from "./level.module.css";

/**
 * TOPICS YOU KNOW?'s end, in the result's style (#996): each topic band's
 * score as the result lists the level bands, the topic quick check's, the
 * words saved, then START PLAYING, which saves them and leaves.
 */
export function TopicResultStep({
  state,
  busy,
  onStart,
}: {
  state: Extract<TopicCheckState, { step: "result" }>;
  busy: boolean;
  onStart: () => void;
}) {
  const t = useTranslations();

  const headingId = useId();

  return (
    <section
      className={`${l.panel} ${l.resultPanel}`}
      aria-labelledby={headingId}
    >
      <h2 id={headingId} className={l.heading}>
        {t("levelCheck.topicsResultHeading")}
      </h2>
      <ul className={l.bandRows}>
        {state.checked.map((b) => {
          const counts = { n: b.known.length, of: b.real };

          return (
            <ResultRow
              key={b.topic}
              dot={b.passed ? l.dotPassed : l.dotUnchecked}
              name={t(`topics.names.${b.topic}`)}
              stat={
                b.passed
                  ? {
                      wide: t("levelCheck.passed", counts),
                      narrow: t("levelCheck.passedShort", counts),
                    }
                  : t("levelCheck.notPassed", counts)
              }
            />
          );
        })}
        {state.quick && <QuickRow quick={state.quick} />}
      </ul>
      <span className={l.levelName}>
        {t("levelCheck.saved", { n: state.saved.length })}
      </span>
      <Button
        variant="primary"
        className={l.go}
        aria-disabled={busy}
        // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to the next action at the end, as at game over (docs/standards/ui-and-accessibility.md section 6).
        autoFocus
        onClick={onStart}
      >
        {t("levelCheck.start")}
      </Button>
    </section>
  );
}
