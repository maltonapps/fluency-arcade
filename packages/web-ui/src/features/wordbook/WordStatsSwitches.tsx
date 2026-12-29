import {
  SPEED_RANGES,
  type SpeedRange,
} from "@fluency-arcade/core/features/wordbook/speedLanes";

import type { Translator } from "../../i18n/translator.ts";
import type { SiteLink } from "../progress-page/progressSite.ts";
import { gameClass, GameMarker } from "./GameMarker.tsx";
import { chipHref, wordStatsHref } from "./wordStatsPageUrl.ts";
import type { WordStatsSite } from "./wordStatsSite.ts";

import u from "../../components/ui/ui.module.css";
import s from "./wordStatsPage.module.css";

/** Where the switch's links lead; left out in the skeleton, whose switch is inert. */
type Place = {
  Link: SiteLink;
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
  t,
  range,
  place,
}: {
  t: Translator;
  range: SpeedRange | null;
  place?: Place;
}) {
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
          <place.Link
            key={r}
            href={wordStatsHref(
              place.itemId,
              r,
              place.chosen,
              place.keys,
              place.list,
            )}
            aria-current={r === range ? "page" : undefined}
            className={className}
          >
            {text}
          </place.Link>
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
  site: { t, SwitchLink },
  itemId,
  range,
  chosen,
  games,
  list,
}: {
  site: WordStatsSite;
  itemId: string;
  range: SpeedRange;
  chosen: readonly string[];
  games: { key: string; look: number; name: string }[];
  list: string;
}) {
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
            <span className={u.srOnly}>
              {t(on ? "wordStats.chipOn" : "wordStats.chipOff")}
            </span>
          </>
        );

        return (
          <li key={g.key}>
            {href ? (
              <SwitchLink href={href} className={className}>
                {inside}
              </SwitchLink>
            ) : (
              <span className={className}>{inside}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
