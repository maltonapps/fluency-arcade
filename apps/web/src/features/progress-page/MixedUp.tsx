import type { MixedPair } from "@fluency-arcade/core/features/wordbook/mixedUp";
import { langText, mainMeaning } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useId } from "react";

import f from "./findings.module.css";

/** MIXED UP (#1212): the pair mixed up most, each its target word and main meaning, over how many times, and STUDY, which opens study mode on every mixed-up word. */
export function MixedUp({
  pack,
  pair: { itemIds, times },
}: {
  pack: LanguagePack;
  pair: MixedPair;
}) {
  const t = useTranslations();
  const id = useId();
  const [a, b2] = itemIds.map((itemId) => findItem(pack, itemId));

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
        <Link
          href="/study/session?deck=mixed"
          aria-label={t("wordbook.focus.mixedStudyAria", {
            a: a.target,
            b: b2.target,
          })}
          className={f.action}
        >
          {t("study.study")}
        </Link>
      </div>
    </div>
  );
}
