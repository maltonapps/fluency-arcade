import { WORDBOOK } from "@fluency-arcade/core/config/game";
import {
  countHeights,
  shareHeights,
} from "@fluency-arcade/core/features/wordbook/barHeights";
import type { ProgressWeek } from "@fluency-arcade/core/features/wordbook/progressWeeks";

import type { Translator } from "../../i18n/translator.ts";

import b from "./boards.module.css";

/** One chart's bars, oldest week first, each 0 to 1 of the chart's height. */
function Bars({
  t,
  heights,
  label,
}: {
  t: Translator;
  heights: readonly number[];
  label: string;
}) {
  return (
    <>
      <div role="img" aria-label={label} className={b.bars}>
        {heights.map((h, i) => (
          <span
            // Fixed while shown: one bar per week, oldest first.
            key={i}
            className={i === heights.length - 1 ? b.barNow : b.bar}
            style={{ height: `${String(100 * h)}%` }}
          />
        ))}
      </div>
      <div className={b.axis} aria-hidden="true">
        <span>
          {t("wordbook.progress.weeksAgo", { n: heights.length - 1 })}
        </span>
        <span>{t("wordbook.progress.thisWeek")}</span>
      </div>
    </>
  );
}

/** A chart's caption: its name, this week's value and the change since last week. */
function Caption({
  t,
  name,
  value,
  change,
}: {
  t: Translator;
  name: string;
  value: string;
  change: number | null;
}) {
  return (
    <figcaption className={b.figcaption}>
      <span className={b.caption}>{name}</span>
      <span className={b.value}>{value}</span>
      {change === null ? (
        // Its room on a desktop, so the chart is as tall as the skeleton's.
        <span className={`${b.change} ${b.heldRoom}`} aria-hidden="true">
          {t("wordbook.progress.change", { n: 0 })}
        </span>
      ) : (
        <span className={change < 0 ? b.changeDown : b.change}>
          {t("wordbook.progress.change", { n: change })}
        </span>
      )}
    </figcaption>
  );
}

/** Text that only holds its room: its width and its lines, never seen. */
const UNSEEN = `${b.block} ${b.unseen}`;

/** The charts while they load: their own lines with flat blocks for the figures, so they are as tall as the loaded ones. */
export function ProgressChartsSkeleton({ t }: { t: Translator }) {
  const weeks = WORDBOOK.chartWeeks - 1;

  return (
    <div className={b.charts}>
      {(["solid", "right"] as const).map((chart) => (
        <div key={chart} className={b.chart}>
          <span className={b.figcaption}>
            <span className={b.caption}>{t(`wordbook.progress.${chart}`)}</span>
            <span className={`${b.value} ${UNSEEN}`}>00</span>
            <span className={`${b.change} ${UNSEEN}`}>
              {t("wordbook.progress.change", { n: 0 })}
            </span>
          </span>
          <span className={`${b.bars} ${b.block}`} />
          <span className={`${b.axis} ${b.unseen}`}>
            <span>{t("wordbook.progress.weeksAgo", { n: weeks })}</span>
            <span>{t("wordbook.progress.thisWeek")}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

/**
 * PROGRESS's two weekly charts (two weeks or more): SOLID ITEMS at each
 * week's end and the share of RIGHT ANSWERS in it, each with this week's
 * value and its change in items or points. A week with no answers has no
 * right share: its bar is empty and it has no change.
 */
export function ProgressCharts({
  t,
  weeks,
}: {
  t: Translator;
  weeks: ProgressWeek[];
}) {
  const solid = weeks.map((w) => w.solid);
  const points = weeks.map((w) =>
    w.right === null ? null : Math.round(w.right * 100),
  );
  const first = 0;
  const last = weeks.length - 1;
  const before = last - 1;
  const pct = (p: number | null, none: string) =>
    p === null ? none : t("wordbook.progress.percent", { n: p });
  const pointsThen = points[before];
  const pointsNow = points[last];

  return (
    <div className={b.charts}>
      <figure className={b.chart}>
        <Caption
          t={t}
          name={t("wordbook.progress.solid")}
          value={String(solid[last])}
          change={solid[last] - solid[before]}
        />
        <Bars
          t={t}
          heights={countHeights(solid)}
          label={t("wordbook.progress.solidAria", {
            first: solid[first],
            last: solid[last],
            weeks: weeks.length - 1,
          })}
        />
      </figure>
      <figure className={b.chart}>
        <Caption
          t={t}
          name={t("wordbook.progress.right")}
          value={pct(pointsNow, t("wordbook.progress.none"))}
          change={
            pointsNow == null || pointsThen == null
              ? null
              : pointsNow - pointsThen
          }
        />
        <Bars
          t={t}
          heights={shareHeights(points)}
          label={t("wordbook.progress.rightAria", {
            first: pct(points[first], t("wordbook.progress.noAnswers")),
            last: pct(pointsNow, t("wordbook.progress.noAnswers")),
            weeks: weeks.length - 1,
          })}
        />
      </figure>
    </div>
  );
}
