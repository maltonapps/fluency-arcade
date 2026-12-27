"use client";

import { graphemes } from "@fluency-arcade/core/lib/graphemes";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";

import { EscapeBack } from "../../components/EscapeBack";
import { TopBar } from "../../components/TopBar";
import { TOPICS_PATH } from "./topicsPath";

import n from "../../components/nav.module.css";
import c from "./lessons.module.css";

/**
 * A lesson's top bar, over all three of its steps: BACK to the topics
 * screen (Escape too), the topic's name on the study area's strip, LESSON n
 * OF m (n/m on a phone, as wide as its last value) and the sound button.
 * `lesson` is null in the page's fallback, before the topic is read: the
 * strip and the count wait empty.
 */
export function LessonBar({
  lesson,
}: {
  lesson: { name: string; n: number; of: number } | null;
}) {
  const t = useTranslations();

  return (
    <TopBar
      lead={
        <>
          <EscapeBack href={TOPICS_PATH} />
          <Link
            href={TOPICS_PATH}
            className={n.back}
            aria-label={t("nav.backAria")}
          >
            &lt;<span className={n.backLabel}> {t("nav.back")}</span>
          </Link>
        </>
      }
      title={
        <h1
          className={`${n.areaTitle} ${n.areaStudy} ${n.titleOwnRow} ${c.topicStrip}`}
          style={
            {
              "--chars": Math.max(1, graphemes(lesson?.name ?? "").length),
            } as CSSProperties
          }
        >
          {lesson?.name ?? "\u00a0"}
        </h1>
      }
      status={
        lesson && (
          <span className={c.lessonCount}>
            {(["lesson", "lessonShort"] as const).map((key) => (
              <span key={key} className={c[key]}>
                <span>
                  {t(`lessons.${key}`, { n: lesson.n, of: lesson.of })}
                </span>
                <span className={c.widest} aria-hidden="true">
                  {t(`lessons.${key}`, { n: lesson.of, of: lesson.of })}
                </span>
              </span>
            ))}
          </span>
        )
      }
      account={null}
    />
  );
}
