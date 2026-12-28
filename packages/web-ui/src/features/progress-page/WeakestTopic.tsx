import type { WeakTopic } from "@fluency-arcade/core/features/wordbook/weakestTopic";
import { useId } from "react";

import type { ProgressSite } from "./progressSite.ts";

import f from "./findings.module.css";

/** WEAKEST TOPIC (#1033): the topic's name over its SOLID words, and STUDY, which opens study mode on it (#1245). */
export function WeakestTopic({
  site,
  weak: { topic, solid, total },
}: {
  site: ProgressSite;
  weak: WeakTopic;
}) {
  const { t } = site;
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
        <site.Link
          href={site.practiceHref({ topic })}
          aria-label={t("wordbook.focus.weakTopicStudyAria", {
            name: name.toLowerCase(),
          })}
          className={f.action}
        >
          {t("study.study")}
        </site.Link>
      </div>
    </div>
  );
}
