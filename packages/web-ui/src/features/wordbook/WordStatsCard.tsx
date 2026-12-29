import { secondsText } from "@fluency-arcade/core/features/wordbook/rowText";
import {
  gameKey,
  type SpeedGame,
  type SpeedRange,
  wordSpeed,
} from "@fluency-arcade/core/features/wordbook/speedLanes";
import { readChosen } from "@fluency-arcade/core/features/wordbook/speedParams";
import { gameWayText } from "@fluency-arcade/core/features/wordbook/wayText";
import type { Item, PackShell } from "@fluency-arcade/core/packs/types";

import type { Translator } from "../../i18n/translator.ts";
import { LaneChart, type LaneSeries } from "./LaneChart.tsx";
import { PlayerDay, type ServerDay } from "./PlayerDay.tsx";
import { StatsKey } from "./StatsKey.tsx";
import { WordStatsFrame, WordStatsHead } from "./WordStatsParts.tsx";
import type { WordPageStats, WordStatsSite } from "./wordStatsSite.ts";
import { CompareChips, RangeSwitch } from "./WordStatsSwitches.tsx";

import s from "./wordStatsPage.module.css";

/**
 * A word stats page's card (round 72 v2, B · Speed lanes): the word and its
 * counts, the time range and compare chips, the TYPICAL SPEED chart of the
 * chosen games, and BY GAME, one row per game and direction with its own
 * chart, then the key.
 */
export function WordStatsCard({
  site,
  pack,
  item,
  stats,
  range,
  games: named,
  list,
}: {
  site: WordStatsSite;
  pack: PackShell;
  item: Item;
  stats: WordPageStats;
  range: SpeedRange;
  /** The URL's `?games=`. */
  games: string | string[] | undefined;
  /** The Wordbook list the page was opened from (`readList`), which its links keep. */
  list: string;
}) {
  const { t } = site;
  const itemId = item.id;
  const { slots, games } = wordSpeed(stats.rounds, range, stats.at);
  const keys = games.map(gameKey);
  const chosen = readChosen({ games: named }, keys);
  const from = { at: slots.firstDay.getTime(), serverNow: stats.at.getTime() };
  const rows = games.map((g, look) => ({
    ...g,
    key: gameKey(g),
    look,
    name: gameWayText(t, pack.meta, g),
  }));

  return (
    <WordStatsFrame
      head={<WordStatsHead t={t} pack={pack} item={item} stats={stats} />}
    >
      <div className={s.controls}>
        <RangeSwitch
          t={t}
          range={range}
          place={{ Link: site.SwitchLink, itemId, chosen, keys, list }}
        />
        {/* One game keeps its one chip, the chart line's key, so the row is always there. */}
        <CompareChips
          site={site}
          itemId={itemId}
          range={range}
          chosen={chosen}
          games={rows}
          list={list}
        />
      </div>
      <section className={s.section}>
        <h3 className={s.sectionHead}>{t("wordStats.typicalSpeed")}</h3>
        <LaneChart
          series={rows.filter((g) => chosen.includes(g.key))}
          from={from}
        />
        <p className={s.axis} aria-hidden="true">
          <span>
            <PlayerDay day={from} />
          </span>
          <span>{t("days.today")}</span>
        </p>
      </section>
      <section className={s.section}>
        <h3 className={s.sectionHead}>{t("wordbook.card.byGame")}</h3>
        <GameLanes t={t} rows={rows} from={from} />
      </section>
      <StatsKey />
    </WordStatsFrame>
  );
}

/** BY GAME: one row per game and direction, its count, its own chart and its typical speed. */
function GameLanes({
  t,
  rows,
  from,
}: {
  t: Translator;
  rows: (SpeedGame & LaneSeries & { key: string })[];
  from: ServerDay;
}) {
  return (
    <ul className={s.games}>
      {rows.map((g) => (
        <li key={g.key} className={s.game}>
          <span className={s.gameName}>
            <span className={s.way}>{g.name}</span>
            <span className={g.weak ? s.countWeak : s.count}>
              {t(
                g.weak
                  ? "wordbook.card.gameCountWeak"
                  : "wordbook.card.gameCount",
                { right: g.right, total: g.total },
              )}
            </span>
          </span>
          <LaneChart series={[g]} from={from} mini />
          <span className={s.typical}>
            <span className={s.typicalValue}>
              {secondsText(g.typicalMs, t)}
            </span>
            <span className={s.typicalLabel}>{t("wordbook.card.typical")}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
