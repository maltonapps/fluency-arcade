import type { ShownBreakdown } from "@fluency-arcade/core/features/progress-page/breakdown";
import type { Progress } from "@fluency-arcade/core/features/progress-page/progressJson";
import type {
  ProgressSeries,
  ProgressWindow,
} from "@fluency-arcade/core/features/progress-page/progressSeries";
import { dayText } from "@fluency-arcade/core/features/progress-page/progressText";
import { focusKindName } from "@fluency-arcade/core/features/wordbook/focusKindName";
import type { PackShell } from "@fluency-arcade/core/packs/types";

import { FiguresCard } from "./FiguresCard.tsx";
import { HelpButton } from "./HelpButton.tsx";
import type { ProgressSite } from "./progressSite.ts";
import { WindowSwitch } from "./WindowSwitch.tsx";

import p from "./progress.module.css";

/** The pack's language and how long the account has played it: a flat block while loading. */
function Since({
  site,
  series,
}: {
  site: ProgressSite;
  series: ProgressSeries | null;
}) {
  const { t } = site;
  const { lang } = site;

  if (!series) {
    return <span className={`${p.block} ${p.sinceBlock}`} />;
  }

  const { since } = series;

  if (!since) {
    return <span className={p.since}>{t("progressPage.firstWeek")}</span>;
  }

  const date = dayText(since, series.points.at(-1)?.end ?? since, lang);

  return (
    <span className={p.since}>
      {series.firstWeek
        ? t("progressPage.firstWeekSince", { date })
        : t("progressPage.since", { date })}
    </span>
  );
}

/** The ? button's dialog: what each figure means, and what the chosen breakdown counts. */
function Help({
  site,
  by,
  pack,
}: {
  site: ProgressSite;
  by: ShownBreakdown;
  pack: PackShell;
}) {
  const { t } = site;
  const typingRace = t("modes.typing-race");

  return (
    <HelpButton
      label={t("progressPage.help.open")}
      title={t("progressPage.help.title")}
      close={t("progressPage.help.close")}
      closeLabel={t("progressPage.help.closeLabel")}
      lines={[
        {
          term: t("progressPage.names.solid"),
          text: t("progressPage.help.solid"),
        },
        {
          term: t("progressPage.names.right"),
          text: t("progressPage.help.right", { typingRace }),
        },
        {
          term: t("progressPage.speed.name"),
          text: t("progressPage.help.speed"),
        },
        {
          term: t("progressPage.names.tooSlow"),
          text: t("progressPage.help.tooSlow"),
        },
        {
          term: t("progressPage.names.coverage"),
          text: t("progressPage.help.coverage"),
        },
        {
          term: t("progressPage.breakdown.name"),
          text: t(`progressPage.breakdown.foot.${by}`, {
            listening: focusKindName("toTarget", pack, t),
            danceOff: t("modes.listening"),
            sentenceBuilding: t("modes.sentence-building"),
            nounsRow: t("progressPage.breakdown.skills.noun").toUpperCase(),
            listeningRow: t(
              "progressPage.breakdown.skills.listening",
            ).toUpperCase(),
            sentenceOrderRow: t(
              "progressPage.breakdown.skills.sentence-order",
            ).toUpperCase(),
            typingRace,
          }),
        },
      ]}
    />
  );
}

/**
 * The top of the Progress page for one pack (round 73, option B): the pack,
 * the ? button and the window switch, then the figure rings. While
 * `progress` loads (null) every name is in place, the rings are tracks and
 * the numbers flat blocks, so nothing moves when they arrive.
 */
export function ProgressFigures({
  site,
  language,
  pack,
  window,
  by,
  progress,
  locked,
}: {
  site: ProgressSite;
  /** The pack's target language, as the interface names it; null in the page's shell, before the pack is read. */
  language: string | null;
  pack: PackShell;
  window: ProgressWindow;
  /** The breakdown's switch, which the window switch keeps and the ? dialog explains. */
  by: ShownBreakdown;
  /** Null while loading. */
  progress: Progress | null;
  /** Whether a free account sees the premium stats locked (`loadStatsLock`). */
  locked: boolean;
}) {
  const series = progress?.series ?? null;

  return (
    <>
      <div className={p.head}>
        <p className={p.pack}>
          {language === null ? (
            <span className={`${p.block} ${p.langBlock}`} />
          ) : (
            <span className={p.lang}>{language.toUpperCase()}</span>
          )}
          <Since site={site} series={series} />
        </p>
        <Help site={site} by={by} pack={pack} />
        <WindowSwitch site={site} window={window} by={by} locked={locked} />
      </div>
      <FiguresCard
        site={site}
        window={window}
        series={series}
        total={progress?.coverage.reduce((n, c) => n + c.size, 0) ?? 0}
        locked={locked}
      />
    </>
  );
}
