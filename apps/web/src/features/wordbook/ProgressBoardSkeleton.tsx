import { LABELS } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { useTranslations } from "next-intl";

import { LabelMeter } from "@fluency-arcade/web-ui/features/wordbook/LabelMeter.tsx";

import { Bar } from "../../components/Skeleton";
import { DueTomorrow } from "./DueTomorrow";
import { LABEL_CLASS } from "./GroupHead";
import { ProgressChartsSkeleton } from "./ProgressCharts";
import { ProgressLinks } from "./ProgressLinks";

import b from "./boards.module.css";

/**
 * PROGRESS while it loads (rounds 52 and 79, loading): its heading, labels
 * and buttons in place, flat blocks where the numbers and bars go, in the
 * board's own classes so nothing moves when they arrive. Inside the
 * Wordbook's inert skeleton.
 */
export function ProgressBoardSkeleton() {
  const t = useTranslations();

  return (
    <section className={b.board}>
      <div className={b.boardHead}>
        <h2 className={b.title}>{t("wordbook.progress.title")}</h2>
        <span className={b.since}>
          <Bar width={12} />
        </span>
      </div>
      <div className={b.counts}>
        {LABELS.map((label) => {
          const count = (
            <>
              <span className={b.countName}>
                <LabelMeter label={label} />
                {t(`wordbook.labels.${label}`)}
              </span>
              <span className={`${b.block} ${b.countBlock}`} />
            </>
          );
          const className = `${b.count} ${LABEL_CLASS[label]}`;

          return label === "due" ? (
            <div key={label} className={`${className} ${b.dueTile}`}>
              <span className={b.dueCount}>
                {count}
                <DueTomorrow tomorrow={null} />
              </span>
              <span className={b.practise}>{t("wordbook.focus.practise")}</span>
            </div>
          ) : (
            <span key={label} className={className}>
              {count}
            </span>
          );
        })}
      </div>
      <ProgressChartsSkeleton />
      <ProgressLinks />
    </section>
  );
}
