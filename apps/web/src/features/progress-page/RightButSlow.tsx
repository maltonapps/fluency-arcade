import { secondsText } from "@fluency-arcade/core/features/wordbook/rowText";
import type { SlowWords } from "@fluency-arcade/core/features/wordbook/wordbook";
import { langText } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useId } from "react";

import f from "./findings.module.css";

/** RIGHT BUT SLOW (#1212): how many words are known but slow, over the slowest and its typical time, and STUDY, which opens study mode on them. */
export function RightButSlow({
  pack,
  slow: { count, slowest },
}: {
  pack: LanguagePack;
  slow: SlowWords;
}) {
  const t = useTranslations();
  const id = useId();
  const item = findItem(pack, slowest.itemId);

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
        <Link
          href="/study/session?deck=slow"
          aria-label={t("wordbook.focus.slowStudyAria", { n: count })}
          className={f.action}
        >
          {t("study.study")}
        </Link>
      </div>
    </div>
  );
}
