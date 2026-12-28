import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { secondsText } from "@fluency-arcade/core/features/wordbook/rowText";
import {
  gameKey,
  type SpeedGame,
  type SpeedRange,
  wordSpeed,
} from "@fluency-arcade/core/features/wordbook/speedLanes";
import { readChosen } from "@fluency-arcade/core/features/wordbook/speedParams";
import { gameWayText } from "@fluency-arcade/core/features/wordbook/wayText";
import type { WordbookDetail } from "@fluency-arcade/core/features/wordbook/wordbook";
import { dayDateText } from "@fluency-arcade/core/lib/dayText";
import type { Item, LanguagePack } from "@fluency-arcade/core/packs/types";
import { Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { LabelTag } from "./LabelTag";
import { LaneChart } from "./LaneChart";
import type { LaneSeries } from "./LaneLine";
import { StatsKey } from "./StatsKey";
import {
  SectionHead,
  statsStyles as s,
  WordStatsFrame,
  WordStatsHead,
} from "./WordStatsParts";
import { CompareChips, RangeSwitch } from "./WordStatsSwitches";

/**
 * A word stats page's card (round 72 v2, B · Speed lanes, phone), the web's
 * `WordStatsCard`: the word and its counts, the time range and compare
 * chips, the TYPICAL SPEED chart of the chosen games, and BY GAME, one row
 * per game and direction with its own chart, then the key. The range and
 * games are cut from the word's answers here, so switching reads nothing.
 */
export function WordStatsCard({
  pack,
  item,
  stats,
  label,
  range,
  games: named,
}: {
  pack: LanguagePack;
  item: Item;
  /** At least one answer. */
  stats: WordbookDetail;
  label: Label;
  range: SpeedRange;
  /** The route's `games` param. */
  games: string | undefined;
}) {
  const t = useTranslations();
  const lang = useLocale();
  // As of when the stats were read, as the opened row's lanes.
  const now = stats.lanes.at;
  const { slots, games } = wordSpeed(stats.answers, range, now);
  const keys = games.map(gameKey);
  const chosen = readChosen({ games: named }, keys);
  const from = dayDateText(slots.firstDay, lang, t, now);
  const lastAt = stats.answers.at(0)?.at ?? now;
  const rows = games.map((g, look) => ({
    ...g,
    key: gameKey(g),
    look,
    name: gameWayText(t, pack.meta, g),
  }));

  return (
    <WordStatsFrame>
      <WordStatsHead
        pack={pack}
        item={item}
        tag={<LabelTag label={label} />}
        score={t("wordStats.score", { right: stats.right, total: stats.total })}
        lastSeen={t("wordStats.lastSeen", {
          day: dayDateText(lastAt, lang, t, now),
        })}
      />
      <View style={s.section}>
        <RangeSwitch range={range} />
        <CompareChips chosen={chosen} games={rows} />
      </View>
      <View style={s.section}>
        <SectionHead>{t("wordStats.typicalSpeed")}</SectionHead>
        <LaneChart
          series={rows.filter((g) => chosen.includes(g.key))}
          from={from}
        />
        <View aria-hidden style={s.axis}>
          <Text style={s.axisText}>{from}</Text>
          <Text style={s.axisText}>{t("days.today")}</Text>
        </View>
      </View>
      <View style={s.section}>
        <SectionHead>{t("wordbook.card.byGame")}</SectionHead>
        <View style={s.games}>
          {rows.map((g, i) => (
            <GameLane
              key={g.key}
              game={g}
              from={from}
              last={i === rows.length - 1}
            />
          ))}
        </View>
      </View>
      <StatsKey />
    </WordStatsFrame>
  );
}

/** One BY GAME row: its name and count, its typical speed, and its own chart full width under them. */
function GameLane({
  game: g,
  from,
  last,
}: {
  game: SpeedGame & LaneSeries;
  from: string;
  last: boolean;
}) {
  const t = useTranslations();

  return (
    <View style={[s.game, last && s.gameLast]}>
      <View style={s.top}>
        <View accessible style={s.name}>
          <Text style={s.way}>{g.name}</Text>
          <Text style={[s.count, g.weak && s.countWeak]}>
            {t(
              g.weak
                ? "wordbook.card.gameCountWeak"
                : "wordbook.card.gameCount",
              { right: g.right, total: g.total },
            )}
          </Text>
        </View>
        <View accessible style={s.typical}>
          <Text style={s.typicalValue}>{secondsText(g.typicalMs, t)}</Text>
          <Text style={s.typicalLabel}>{t("wordbook.card.typical")}</Text>
        </View>
      </View>
      <LaneChart series={[g]} from={from} mini />
    </View>
  );
}
