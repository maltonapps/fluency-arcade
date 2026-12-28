"use client";

import type { DueItem } from "@fluency-arcade/core/features/wordbook/dueToday";
import {
  type Label,
  LABELS,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { ProgressWeek } from "@fluency-arcade/core/features/wordbook/progressWeeks";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useId } from "react";
import { useTranslations } from "use-intl";

import { DueCount } from "./DueCount.tsx";
import { DueTomorrow } from "./DueTomorrow.tsx";
import { LABEL_CLASS } from "./GroupHead.tsx";
import { LabelMeter } from "./LabelMeter.tsx";
import { ProgressCharts } from "./ProgressCharts.tsx";
import { ProgressLinks } from "./ProgressLinks.tsx";
import type { WordbookSite } from "./wordbookSite.ts";

import b from "./boards.module.css";

/** What PROGRESS reads: its weeks, and the items due today. */
export type ProgressBoards = {
  weeks: ProgressWeek[];
  due: readonly DueItem[];
};

/**
 * PROGRESS, first on the Wordbook (round 79, option A; board Wb52Progress):
 * one count per label in the list's order, each a link to its group
 * (`countHref`) while it has items, DUE's wider with PRACTISE beside it and
 * how many items come due tomorrow under it (#603), then the SOLID ITEMS and
 * RIGHT ANSWERS charts, beside the counts on a desktop, and GALLERY and ALL
 * PROGRESS. In the account's first week, a line takes the charts' place.
 */
export function ProgressBoard({
  site,
  pack,
  counts,
  countHref,
  tomorrow,
  boards: { weeks, due },
}: {
  site: WordbookSite;
  pack: LanguagePack;
  /** Every item's label counts, both kinds. */
  counts: Record<Label, number>;
  /** Where a label's count leads: its group, on this list or the other kind's; null while the search or filters hide it. */
  countHref: (label: Label) => string | null;
  /** Items coming due tomorrow, following the search and filters; null while they load. */
  tomorrow: number | null;
  boards: ProgressBoards;
}) {
  const t = useTranslations();
  const id = useId();
  const firstWeek = weeks.length <= 1;

  return (
    <section aria-labelledby={id} className={b.board}>
      <div className={b.boardHead}>
        <h2 id={id} className={b.title}>
          {t("wordbook.progress.title")}
        </h2>
        <span className={b.since}>
          {firstWeek
            ? t("wordbook.progress.firstWeek")
            : t("wordbook.progress.weeks", { n: weeks.length })}
        </span>
      </div>
      <div className={b.counts}>
        {LABELS.map((label) => (
          <LabelCount
            key={label}
            site={site}
            pack={pack}
            label={label}
            n={counts[label]}
            href={countHref(label)}
            tomorrow={tomorrow}
            due={due}
          />
        ))}
      </div>
      {firstWeek ? (
        <p className={b.text}>{t("wordbook.progress.firstWeekBody")}</p>
      ) : (
        <ProgressCharts t={t} weeks={weeks} />
      )}
      <ProgressLinks t={t} site={site} />
    </section>
  );
}

/** One label's count, a link to its group while it has items and the group is listed. Only DUE's reads `tomorrow` and `due`. */
function LabelCount({
  site,
  pack,
  label,
  n,
  href,
  tomorrow,
  due,
}: {
  site: WordbookSite;
  pack: LanguagePack;
  label: Label;
  n: number;
  href: string | null;
  tomorrow: number | null;
  due: readonly DueItem[];
}) {
  const t = useTranslations();
  const name = t(`wordbook.labels.${label}`);
  const isDue = label === "due";
  const tile = `${b.count} ${LABEL_CLASS[label]}`;
  // DUE's link is the count alone, beside PRACTISE in its tile.
  const className = isDue ? b.dueCount : tile;

  const inner = (
    <>
      <span className={b.countName}>
        <LabelMeter label={label} />
        {name}
      </span>
      <span className={b.countN}>{n}</span>
      {isDue && <DueTomorrow t={t} tomorrow={tomorrow} />}
    </>
  );

  const count =
    // A label with no items, or whose group the search or filters hide, has no group to jump to.
    n === 0 || href === null ? (
      <span className={className}>{inner}</span>
    ) : (
      <site.Link
        href={href}
        className={className}
        aria-label={
          isDue && tomorrow
            ? t("wordbook.progress.dueTomorrowAria", { n, tomorrow })
            : t("wordbook.progress.countAria", { n, label: name.toLowerCase() })
        }
      >
        {inner}
      </site.Link>
    );

  return isDue ? (
    <DueCount site={site} pack={pack} className={tile} due={due}>
      {count}
    </DueCount>
  ) : (
    count
  );
}
