import { WORDBOOK } from "@fluency-arcade/core/config/game";
import {
  recallPercent,
  whyText,
} from "@fluency-arcade/core/features/wordbook/labelText";
import type {
  GroupedEntry,
  WordbookDetail,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import { dayDateText } from "@fluency-arcade/core/lib/dayText";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

import { LockedLink } from "@/features/premium/LockedLink";

import { LockIcon } from "@fluency-arcade/web-ui/components/icons/LockIcon.tsx";

import { ByGame } from "./ByGame";
import { LabelTag } from "./LabelTag";
import { LockedByGame } from "./LockedByGame";
import { useRevealOpen } from "./useRevealOpen";
import { clockIcon } from "./WordbookIcons";
import { listBack, listOf, wordStatsPath } from "./wordStatsPageUrl";
import { StatsKey } from "./WordStatsParts";

import l from "@fluency-arcade/web-ui/features/premium/locked.module.css";

import w from "./wordbook.module.css";
import c from "./wordCard.module.css";

/**
 * An opened row (round 55, M3 · final; BY GAME's charts round 72 v2, B): a white card in the row's lavender
 * frame with its label, the chance it is answered right today and when it
 * comes back, four facts, then BY GAME, and MORE › to its word stats page
 * in the footer beside the key; both are locked for a free account (#1435). It opens once the round log's part
 * (`detail`) has arrived or failed, so it opens at its final height and never
 * grows.
 */
export function Details({
  id,
  pack,
  entry,
  at,
  detail,
}: {
  id: string;
  pack: LanguagePack;
  entry: GroupedEntry;
  /** When the labels were worked out, which the comes-back line counts from. */
  at: Date;
  detail: WordbookDetail | "failed";
}) {
  const t = useTranslations();
  const lang = useLocale();
  const drawer = useRevealOpen();
  // MORE › carries the list it was opened from, so the page's BACK returns to it.
  const list = listOf(useSearchParams().toString());
  const ready = detail === "failed" ? null : detail;
  const locked = ready?.locked;

  // RIGHT, FIRST SEEN and LAST PLAYED are the row's own item stats, so they
  // show even when the round log's part failed.
  const facts = [
    {
      label: t("wordbook.card.right"),
      value: String(entry.right),
      unit: t("wordbook.card.rightOf", { total: entry.right + entry.misses }),
    },
    {
      label: t("wordbook.card.streak"),
      value: ready ? String(ready.rightInARow) : t("wordbook.none"),
      unit: ready ? t("wordbook.card.inARow") : "",
    },
    {
      label: t("wordbook.firstSeen"),
      value: dayDateText(entry.firstSeenAt, lang, t),
      unit: "",
    },
    {
      label: t("wordbook.card.lastPlayed"),
      value: dayDateText(entry.lastAt, lang, t),
      unit: "",
    },
  ];

  return (
    <div {...drawer}>
      <div id={id} className={w.details}>
        <div className={c.card}>
          <div className={c.top}>
            <Lead entry={entry} at={at} recall={ready?.recall ?? null} />
            <dl className={c.facts}>
              {facts.map((f) => (
                <div key={f.label} className={c.fact}>
                  <dt className={c.factLabel}>{f.label}</dt>
                  <dd className={c.factValue}>
                    <span className={c.value}>{f.value}</span>
                    {f.unit && <span className={c.unit}>{f.unit}</span>}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          {ready && ready.lanes.games.length > 0 && (
            <ByGame pack={pack} lanes={ready.lanes} />
          )}
          {locked && locked.games.length > 0 && (
            <LockedByGame
              pack={pack}
              games={locked.games}
              from={listBack(list)}
            />
          )}
          <Foot itemId={entry.itemId} list={list} detail={ready} />
        </div>
      </div>
    </div>
  );
}

/** The key to BY GAME's charts, and MORE › to the word stats page, locked for a free account. */
function Foot({
  itemId,
  list,
  detail,
}: {
  itemId: string;
  /** The Wordbook list the row is open on. */
  list: string;
  /** Null when the round log's part failed. */
  detail: WordbookDetail | null;
}) {
  const t = useTranslations();

  return (
    <div className={c.foot}>
      {detail && detail.lanes.games.length > 0 && <StatsKey />}
      {detail?.locked ? (
        <LockedLink
          name={t("wordStats.moreAria")}
          from={listBack(list)}
          className={`${c.more} ${c.lockedMore}`}
        >
          {t("wordStats.more")} <LockIcon className={l.lock} />
        </LockedLink>
      ) : (
        <Link
          href={wordStatsPath(itemId, list)}
          className={c.more}
          aria-label={t("wordStats.moreAria")}
        >
          {t("wordStats.more")} <span aria-hidden="true">›</span>
        </Link>
      )}
    </div>
  );
}

/** The label's tag, the chance the item is answered right today, and when it comes back. */
function Lead({
  entry,
  at,
  recall,
}: {
  entry: GroupedEntry;
  at: Date;
  /** Null until the round log's part reads, or for an item with no card. */
  recall: number | null;
}) {
  const t = useTranslations();
  const low = recall !== null && recall < WORDBOOK.recallLowUnder;

  return (
    <div className={c.lead}>
      <LabelTag label={entry.label.label} />
      <span className={c.howWell}>{t("wordbook.card.howWell")}</span>
      <span className={`${c.hero} ${low ? c.low : ""}`}>
        {recall === null
          ? t("wordbook.none")
          : t("wordbook.card.percent", { n: recallPercent(recall) })}
      </span>
      <span className={c.chance}>{t("wordbook.card.chance")}</span>
      <p className={c.back}>
        {clockIcon}
        <span>{whyText(entry.label, at, t)}</span>
      </p>
    </div>
  );
}
