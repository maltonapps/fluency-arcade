"use client";

import {
  SPEED_RANGES,
  type SpeedRange,
} from "@fluency-arcade/core/features/wordbook/speedLanes";
import Link from "next/link";
import { useTranslations } from "next-intl";

import {
  gameClass,
  GameMarker,
} from "@fluency-arcade/web-ui/features/wordbook/GameMarker.tsx";
import {
  chipHref,
  wordStatsHref,
} from "@fluency-arcade/web-ui/features/wordbook/wordStatsPageUrl.ts";

import s from "@fluency-arcade/web-ui/features/wordbook/wordStatsPage.module.css";

import d from "../duel/game.module.css";

/** Where the switch's links lead; left out in the skeleton, whose switch is inert. */
type Place = {
  itemId: string;
  chosen: readonly string[];
  keys: readonly string[];
  list: string;
};

/**
 * The time range switch: 7 DAYS, 30 DAYS, ALL TIME, each a link to its URL
 * (keeping the chosen games), as the Progress page's window switch. In the
 * skeleton, before the URL is read, no range is on.
 */
export function RangeSwitch({
  range,
  place,
}: {
  range: SpeedRange | null;
  place?: Place;
}) {
  const t = useTranslations();

  return (
    <nav aria-label={t("wordStats.rangeLabel")} className={s.switch}>
      {SPEED_RANGES.map((r) => {
        const className = r === range ? s.switchOn : s.switchLink;
        const text = t(`wordStats.ranges.${r}`);

        return !place ? (
          <span key={r} className={className}>
            {text}
          </span>
        ) : (
          <Link
            key={r}
            href={wordStatsHref(
              place.itemId,
              r,
              place.chosen,
              place.keys,
              place.list,
            )}
            scroll={false}
            aria-current={r === range ? "page" : undefined}
            className={className}
          >
            {text}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * The compare chips: one per game and direction, in its colour and marker,
 * each a link that turns its game off or on the TYPICAL SPEED chart. The
 * last game on has no link, so one always stays on.
 */
export function CompareChips({
  itemId,
  range,
  chosen,
  games,
  list,
}: {
  itemId: string;
  range: SpeedRange;
  chosen: readonly string[];
  games: { key: string; look: number; name: string }[];
  list: string;
}) {
  const t = useTranslations();
  const keys = games.map((g) => g.key);

  return (
    <ul aria-label={t("wordStats.gamesLabel")} className={s.chips}>
      {games.map((g) => {
        const on = chosen.includes(g.key);
        const href = chipHref(itemId, range, chosen, keys, g.key, list);
        const className = `${on ? s.chipOn : s.chipOff} ${gameClass(g.look)}`;
        const inside = (
          <>
            <GameMarker look={g.look} className={s.chipMarker} />
            {g.name}
            <span className={d.srOnly}>
              {t(on ? "wordStats.chipOn" : "wordStats.chipOff")}
            </span>
          </>
        );

        return (
          <li key={g.key}>
            {href ? (
              <Link href={href} scroll={false} className={className}>
                {inside}
              </Link>
            ) : (
              <span className={className}>{inside}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
