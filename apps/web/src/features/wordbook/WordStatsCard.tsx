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
import { useTranslations } from "next-intl";

import {
  LaneChart,
  type LaneSeries,
} from "@fluency-arcade/web-ui/features/wordbook/LaneChart.tsx";
import {
  PlayerDay,
  type ServerDay,
} from "@fluency-arcade/web-ui/features/wordbook/PlayerDay.tsx";
import { StatsKey } from "@fluency-arcade/web-ui/features/wordbook/StatsKey.tsx";

import type { WordStatsData } from "./server/data/wordStatsPage";
import { WordStatsFrame, WordStatsHead } from "./WordStatsParts";
import { CompareChips, RangeSwitch } from "./WordStatsSwitches";

import s from "@fluency-arcade/web-ui/features/wordbook/wordStatsPage.module.css";

/**
 * A word stats page's card (round 72 v2, B · Speed lanes): the word and its
 * counts, the time range and compare chips, the TYPICAL SPEED chart of the
 * chosen games, and BY GAME, one row per game and direction with its own
 * chart, then the key.
 */
export function WordStatsCard({
  pack,
  item,
  stats,
  range,
  games: named,
  list,
}: {
  pack: PackShell;
  item: Item;
  stats: WordStatsData;
  range: SpeedRange;
  /** The URL's `?games=`. */
  games: string | string[] | undefined;
  /** The Wordbook list the page was opened from (`readList`), which its links keep. */
  list: string;
}) {
  const t = useTranslations();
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
      head={<WordStatsHead pack={pack} item={item} stats={stats} />}
    >
      <div className={s.controls}>
        <RangeSwitch range={range} place={{ itemId, chosen, keys, list }} />
        {/* One game keeps its one chip, the chart line's key, so the row is always there. */}
        <CompareChips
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
        <GameLanes rows={rows} from={from} />
      </section>
      <StatsKey />
    </WordStatsFrame>
  );
}

/** BY GAME: one row per game and direction, its count, its own chart and its typical speed. */
function GameLanes({
  rows,
  from,
}: {
  rows: (SpeedGame & LaneSeries & { key: string })[];
  from: ServerDay;
}) {
  const t = useTranslations();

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
