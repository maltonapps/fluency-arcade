"use client";

import { answerHeight } from "@fluency-arcade/core/features/wordbook/answerTimes";
import { secondsText } from "@fluency-arcade/core/features/wordbook/rowText";
import {
  laneOf,
  LANES,
  type SpeedSlot,
} from "@fluency-arcade/core/features/wordbook/speedLanes";
import type { CSSProperties } from "react";
import { useLocale, useTranslations } from "use-intl";

import { gameClass, GameMarker, MissCross } from "./GameMarker.tsx";
import { type ServerDay, usePlayerDay } from "./PlayerDay.tsx";

import s from "./wordStatsPage.module.css";

/** One game's line on a chart: its place in the page's games (its colour and marker), its name and its slots, oldest first. */
export type LaneSeries = { look: number; name: string; slots: SpeedSlot[] };

const MISSES_SHOWN = 3;

/** A slot's x and a time's y on the chart, in percent of its plot. */
const xOf = (i: number, count: number) => (100 * (i + 0.5)) / count;
const yOf = (ms: number) => 100 * (1 - answerHeight(ms));

/**
 * A speed lanes chart (round 72 v2, B · Speed lanes): the FAST, OK and SLOW
 * lanes, and each game's typical speed as a line, one point per time slot
 * that has right answers. The TYPICAL SPEED chart names its lanes on the
 * right; a BY GAME row's (`mini`) shows its misses as ✕ under their slot
 * instead.
 */
export function LaneChart({
  series,
  from,
  mini = false,
}: {
  series: LaneSeries[];
  /** The first day under the chart, for its name ("from 20 NOV"). */
  from: ServerDay;
  mini?: boolean;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const fromDay = usePlayerDay(from);
  const list = new Intl.ListFormat(lang, { type: "unit" });
  const nameOf = (line: LaneSeries) => {
    const points = line.slots.flatMap(({ typicalMs: ms }) =>
      ms === null
        ? []
        : [
            t("wordStats.point", {
              time: secondsText(ms, t),
              lane: t(`wordStats.lanes.${laneOf(ms)}`),
            }),
          ],
    );
    const label =
      points.length > 0
        ? t("wordStats.chartAria", {
            game: line.name,
            from: fromDay,
            points: list.format(points),
          })
        : t("wordStats.chartEmpty", { game: line.name, from: fromDay });
    const missed = line.slots.reduce((n, slot) => n + slot.misses, 0);

    return mini && missed > 0
      ? t("wordStats.chartMissed", { label, n: missed })
      : label;
  };

  return (
    <div
      className={mini ? s.mini : s.big}
      role="img"
      aria-label={series.map(nameOf).join(". ")}
    >
      <div className={s.plot}>
        {LANES.map(({ lane, from: bottom, to }) => (
          <span
            key={lane}
            className={`${s.lane} ${s[lane]}`}
            style={{ "--from": bottom, "--to": to } as CSSProperties}
          >
            {!mini && (
              <span className={s.laneName}>{t(`wordStats.lanes.${lane}`)}</span>
            )}
          </span>
        ))}
        {series.map((line) => (
          <Line key={line.look} line={line} />
        ))}
      </div>
      {mini && series.map((line) => <Misses key={line.look} line={line} />)}
    </div>
  );
}

/** One game's line through its slots' typical speeds, a marker on each. */
function Line({ line }: { line: LaneSeries }) {
  const count = line.slots.length;
  const points = line.slots.flatMap(({ typicalMs: ms }, i) =>
    ms === null ? [] : [{ x: xOf(i, count), y: yOf(ms) }],
  );

  return (
    <span className={`${s.series} ${gameClass(line.look)}`}>
      {points.length > 1 && (
        <svg
          className={s.line}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <polyline
            points={points
              .map((p) => `${String(p.x)},${String(p.y)}`)
              .join(" ")}
          />
        </svg>
      )}
      {points.map((p) => (
        <GameMarker
          key={p.x}
          look={line.look}
          className={s.point}
          style={
            {
              "--x": `${String(p.x)}%`,
              "--y": `${String(p.y)}%`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}

/** A game's misses as ✕ under the slot they fell in, at most three a slot. */
function Misses({ line }: { line: LaneSeries }) {
  const count = line.slots.length;

  return (
    <span className={s.misses}>
      {line.slots.map((slot, i) =>
        slot.misses > 0 ? (
          <span
            // The slots are fixed while shown.
            key={i}
            className={s.slotMisses}
            style={{ "--x": `${String(xOf(i, count))}%` } as CSSProperties}
          >
            {Array.from(
              { length: Math.min(slot.misses, MISSES_SHOWN) },
              (_, j) => (
                <MissCross key={j} />
              ),
            )}
          </span>
        ) : null,
      )}
    </span>
  );
}
