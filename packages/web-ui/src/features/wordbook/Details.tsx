import { WORDBOOK } from "@fluency-arcade/core/config/game";
import {
  recallPercent,
  whyText,
} from "@fluency-arcade/core/features/wordbook/labelText";
import type {
  GroupedEntry,
  WordbookDetail,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "use-intl";

import { LockIcon } from "../../components/icons/LockIcon.tsx";
import { LockedPart } from "../premium/LockedPart.tsx";
import { ByGame } from "./ByGame.tsx";
import { LabelTag } from "./LabelTag.tsx";
import { LockedByGame } from "./LockedByGame.tsx";
import { usePlayerDay } from "./PlayerDay.tsx";
import { StatsKey } from "./StatsKey.tsx";
import { useRevealOpen } from "./useRevealOpen.ts";
import { clockIcon } from "./WordbookIcons.tsx";
import type { WordbookSite } from "./wordbookSite.ts";
import { listBack } from "./wordStatsPageUrl.ts";

import l from "../premium/locked.module.css";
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
  site,
  list,
  pressed,
  id,
  pack,
  entry,
  at,
  detail,
}: {
  site: WordbookSite;
  /** The Wordbook list the row is open on (`listOf`), which MORE › carries so its page's BACK returns to it. */
  list: string;
  /** Whether a press opened it, which plays its opening. */
  pressed: boolean;
  id: string;
  pack: LanguagePack;
  entry: GroupedEntry;
  /** When the labels were worked out, which the comes-back line counts from. */
  at: Date;
  detail: WordbookDetail | "failed";
}) {
  const drawer = useRevealOpen(pressed);
  const ready = detail === "failed" ? null : detail;
  const locked = ready?.locked;

  return (
    <div {...drawer}>
      <div id={id} className={w.details}>
        <div className={c.card}>
          <div className={c.top}>
            <Lead entry={entry} at={at} recall={ready?.recall ?? null} />
            <Facts entry={entry} at={at} detail={ready} />
          </div>
          {ready && ready.lanes.games.length > 0 && (
            <ByGame pack={pack} lanes={ready.lanes} />
          )}
          {locked && locked.games.length > 0 && (
            <LockedByGame
              site={site}
              pack={pack}
              games={locked.games}
              from={listBack(list)}
            />
          )}
          <Foot site={site} itemId={entry.itemId} list={list} detail={ready} />
        </div>
      </div>
    </div>
  );
}

/** RIGHT, STREAK, FIRST SEEN and LAST PLAYED, its days by the player's calendar. */
function Facts({
  entry,
  at,
  detail,
}: {
  entry: GroupedEntry;
  at: Date;
  /** Null when the round log's part failed. */
  detail: WordbookDetail | null;
}) {
  const t = useTranslations();
  const serverNow = at.getTime();
  const firstSeen = usePlayerDay({
    at: entry.firstSeenAt.getTime(),
    serverNow,
  });
  const lastPlayed = usePlayerDay({ at: entry.lastAt.getTime(), serverNow });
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
      value: detail ? String(detail.rightInARow) : t("wordbook.none"),
      unit: detail ? t("wordbook.card.inARow") : "",
    },
    {
      label: t("wordbook.firstSeen"),
      value: firstSeen,
      unit: "",
    },
    {
      label: t("wordbook.card.lastPlayed"),
      value: lastPlayed,
      unit: "",
    },
  ];

  return (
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
  );
}

/** The key to BY GAME's charts, and MORE › to the word stats page, locked for a free account. */
function Foot({
  site,
  itemId,
  list,
  detail,
}: {
  site: WordbookSite;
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
        <LockedPart
          site={{ t, ...site }}
          name={t("wordStats.moreAria")}
          from={listBack(list)}
          className={`${c.more} ${c.lockedMore}`}
        >
          {t("wordStats.more")} <LockIcon className={l.lock} />
        </LockedPart>
      ) : (
        <site.Link
          href={site.wordHref(itemId, list)}
          className={c.more}
          aria-label={t("wordStats.moreAria")}
        >
          {t("wordStats.more")} <span aria-hidden="true">›</span>
        </site.Link>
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
      <LabelTag t={t} label={entry.label.label} />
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
