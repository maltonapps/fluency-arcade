import type { FoundPack } from "@fluency-arcade/core/features/wordbook/findings";
import { secondsText } from "@fluency-arcade/core/features/wordbook/rowText";
import type { SlowWords } from "@fluency-arcade/core/features/wordbook/wordbook";
import { langText } from "@fluency-arcade/core/game/types";
import { useId } from "react";

import { LangSpan } from "../../components/LangSpan.tsx";
import type { ProgressSite } from "./progressSite.ts";

import f from "./findings.module.css";

/** RIGHT BUT SLOW (#1212): how many words are known but slow, over the slowest and its typical time, and STUDY, which opens study mode on them. */
export function RightButSlow({
  site,
  pack,
  slow: { count, slowest },
}: {
  site: ProgressSite;
  pack: FoundPack;
  slow: SlowWords;
}) {
  const { t } = site;
  const id = useId();
  const item = pack.items.find((i) => i.id === slowest.itemId);

  if (!item) {
    return null;
  }

  return (
    <div role="group" aria-labelledby={id} className={f.part}>
      <h3 id={id} className={f.caption}>
        {t("wordbook.focus.slowTitle")}
      </h3>
      <div className={`${f.weakRow} ${f.slowRow}`}>
        <span className={f.weakTopic}>
          <span className={f.weakName}>
            {t("wordbook.focus.slowCount", { n: count })}
          </span>
          <span className={f.weakSolid}>
            {t.rich("wordbook.focus.slowest", {
              word: () => (
                <LangSpan
                  t={langText(pack.meta.target, item.target)}
                  className={f.slowWord}
                />
              ),
              seconds: secondsText(slowest.typicalMs, t),
            })}
          </span>
        </span>
        <site.Link
          href={site.practiceHref({ deck: "slow" })}
          aria-label={t("wordbook.focus.slowStudyAria", { n: count })}
          className={f.action}
        >
          {t("study.study")}
        </site.Link>
      </div>
    </div>
  );
}
