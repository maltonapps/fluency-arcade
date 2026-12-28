import { WORDBOOK } from "@fluency-arcade/core/config/game";
import type { TroubleWord } from "@fluency-arcade/core/features/wordbook/troubleWords";
import { langText, mainMeaning } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { useTranslations } from "next-intl";
import { useId } from "react";

import { LockedTrouble } from "./LockedFindings";

import f from "./findings.module.css";

/**
 * TROUBLE WORDS: the items the account keeps missing, all time, each with
 * its target word, main meaning and how many it got right. Rows are not
 * links. `locked` more follow for a free account.
 */
export function TroubleWords({
  pack,
  trouble,
  locked,
}: {
  pack: LanguagePack;
  trouble: TroubleWord[];
  locked: number;
}) {
  const t = useTranslations();
  const id = useId();

  return (
    <section aria-labelledby={id} className={f.card}>
      <h2 id={id} className={f.title}>
        {t("wordbook.focus.troubleTitle")}
      </h2>
      <ul className={f.troubleBox}>
        {trouble.map((word) => (
          <TroubleRow key={word.itemId} pack={pack} word={word} />
        ))}
        {locked > 0 && <LockedTrouble count={locked} />}
      </ul>
    </section>
  );
}

/** One trouble word: its target word, its main meaning and its right answers; on a phone and a desktop the figures sit under both. */
function TroubleRow({
  pack,
  word: { itemId, right, total, missedLast },
}: {
  pack: LanguagePack;
  word: TroubleWord;
}) {
  const t = useTranslations();
  const item = findItem(pack, itemId);

  if (!item) {
    return null;
  }

  const { target, base } = pack.meta;
  const missed = missedLast >= WORDBOOK.troubleMissedLast;

  return (
    <li className={f.troubleRow}>
      <span className={f.troubleWord}>
        <LangSpan
          t={langText(target, item.target)}
          className={f.troubleTarget}
        />{" "}
        <LangSpan
          t={langText(base, mainMeaning(item))}
          className={f.troubleMeaning}
        />
      </span>
      <span className={f.troubleStat}>
        <span className={f.troubleRight}>
          {t("wordbook.focus.troubleRight", { right, total })}
        </span>
        {/* With no misses in a row, its room where it has a line of its own, so every row is as tall as the skeleton's. */}
        <span
          className={missed ? f.troubleMissed : `${f.troubleMissed} ${f.held}`}
          aria-hidden={!missed}
        >
          {t("wordbook.focus.troubleMissed", { n: missedLast })}
        </span>
      </span>
    </li>
  );
}
