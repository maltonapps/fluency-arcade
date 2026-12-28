import { secondsText } from "@fluency-arcade/core/features/wordbook/rowText";
import {
  gameKey,
  type WordLanes,
} from "@fluency-arcade/core/features/wordbook/speedLanes";
import { gameWayText } from "@fluency-arcade/core/features/wordbook/wayText";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "use-intl";

import { LaneChart } from "./LaneChart.tsx";
import { PlayerDay } from "./PlayerDay.tsx";

import c from "./wordCard.module.css";

/**
 * BY GAME: one row per game and direction with its count, its speed lanes
 * chart over ALL TIME as the word stats page's BY GAME draws it, and its
 * typical speed; the card's footer holds the key (`StatsKey`).
 */
export function ByGame({
  pack,
  lanes,
}: {
  pack: LanguagePack;
  /** At least one game. */
  lanes: WordLanes;
}) {
  const t = useTranslations();
  const from = {
    at: lanes.firstDay.getTime(),
    serverNow: lanes.at.getTime(),
  };

  return (
    <section className={c.byGame}>
      <h3 className={c.byGameHead}>
        <span>{t("wordbook.card.byGame")}</span>
        <span className={c.span} aria-hidden="true">
          <span>
            <PlayerDay day={from} />
          </span>
          <span>{t("days.today")}</span>
        </span>
        <span className={c.typicalHead} aria-hidden="true">
          {t("wordbook.card.typical")}
        </span>
      </h3>
      <ul className={c.games}>
        {lanes.games.map((g, look) => (
          <li key={gameKey(g)} className={`${c.game} ${g.weak ? c.weak : ""}`}>
            <span className={c.gameName}>
              <span className={c.way}>{gameWayText(t, pack.meta, g)}</span>
              <span className={c.count}>
                {t(
                  g.weak
                    ? "wordbook.card.gameCountWeak"
                    : "wordbook.card.gameCount",
                  { right: g.right, total: g.total },
                )}
              </span>
            </span>
            <span className={c.chart}>
              <LaneChart
                series={[
                  { look, name: gameWayText(t, pack.meta, g), slots: g.slots },
                ]}
                from={from}
                mini
              />
            </span>
            <span className={c.typical}>
              <span className={c.typicalValue}>
                {secondsText(g.typicalMs, t)}
              </span>
              <span className={c.typicalLabel}>
                {t("wordbook.card.typical")}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
