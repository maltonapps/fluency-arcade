import type { WeakTopic } from "@fluency-arcade/core/features/wordbook/weakestTopic";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useId } from "react";

import f from "./findings.module.css";

/** WEAKEST TOPIC (#1033): the topic's name over its SOLID words, and STUDY, which opens study mode on it (#1245). */
export function WeakestTopic({
  weak: { topic, solid, total },
}: {
  weak: WeakTopic;
}) {
  const t = useTranslations();
  const id = useId();
  const name = t(`topics.names.${topic}`);

  return (
    <div role="group" aria-labelledby={id} className={f.part}>
      <h3 id={id} className={f.caption}>
        {t("wordbook.focus.weakTopicTitle")}
      </h3>
      <div className={f.weakRow}>
        <span className={f.weakTopic}>
          <span className={f.weakName}>{name}</span>
          <span className={f.weakSolid}>
            {t("wordbook.focus.weakTopicSolid", { solid, total })}
          </span>
        </span>
        <Link
          href={`/study/session?topic=${topic}`}
          aria-label={t("wordbook.focus.weakTopicStudyAria", {
            name: name.toLowerCase(),
          })}
          className={f.action}
        >
          {t("study.study")}
        </Link>
      </div>
    </div>
  );
}
