import type { FoundPack } from "@fluency-arcade/core/features/wordbook/findings";
import type { MixedPair } from "@fluency-arcade/core/features/wordbook/mixedUp";
import { langText, mainMeaning } from "@fluency-arcade/core/game/types";
import { useId } from "react";

import { LangSpan } from "../../components/LangSpan.tsx";
import type { ProgressSite } from "./progressSite.ts";

import f from "./findings.module.css";

/** MIXED UP (#1212): the pair mixed up most, each its target word and main meaning, over how many times, and STUDY, which opens study mode on every mixed-up word. */
export function MixedUp({
  site,
  pack,
  pair: { itemIds, times },
}: {
  site: ProgressSite;
  pack: FoundPack;
  pair: MixedPair;
}) {
  const { t } = site;
  const id = useId();
  const [a, b2] = itemIds.map((itemId) =>
    pack.items.find((i) => i.id === itemId),
  );

  if (!a || !b2) {
    return null;
  }

  const { target, base } = pack.meta;
  const word = (item: typeof a) => (
    <span>
      <LangSpan t={langText(target, item.target)} />{" "}
      <LangSpan
        t={langText(base, mainMeaning(item))}
        className={f.pairMeaning}
      />
    </span>
  );

  return (
    <div role="group" aria-labelledby={id} className={f.part}>
      <h3 id={id} className={f.caption}>
        {t("wordbook.focus.mixedTitle")}
      </h3>
      <div className={`${f.weakRow} ${f.pairRow}`}>
        <span className={f.weakTopic}>
          <span className={`${f.weakName} ${f.pairWords}`}>
            {t.rich("wordbook.focus.mixedPair", {
              a: () => word(a),
              b: () => word(b2),
            })}
          </span>
          <span className={f.weakSolid}>
            {t("wordbook.focus.mixedTimes", { n: times })}
          </span>
        </span>
        <site.Link
          href={site.practiceHref({ deck: "mixed" })}
          aria-label={t("wordbook.focus.mixedStudyAria", {
            a: a.target,
            b: b2.target,
          })}
          className={f.action}
        >
          {t("study.study")}
        </site.Link>
      </div>
    </div>
  );
}
