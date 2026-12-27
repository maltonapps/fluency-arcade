"use client";

import { sizeMax } from "@fluency-arcade/core/features/study/studyOptions";
import { useFormatter, useTranslations } from "next-intl";
import { useId } from "react";

import b from "./board.module.css";

/**
 * SIZE: a slider from `min` to the deck's count (up to `sizeMax`), and
 * "10 / 12" beside it. Null `count` while the deck is unknown (a guest, a
 * failed read, the skeleton): the slider is off and the total reads "–".
 */
export function SizeRow({
  size,
  min,
  count,
  locked = false,
  onSize,
}: {
  size: number;
  min: number;
  count: number | null;
  /** A guest's: greyed, the slider off. */
  locked?: boolean;
  onSize: (n: number) => void;
}) {
  const t = useTranslations();
  const format = useFormatter();
  const id = useId();
  const max = count === null ? size : Math.max(sizeMax(count), 1);
  const low = Math.min(min, max);
  // One size only (a 5-word deck as a drill): the thumb sits at the right
  // end, as all of them, and the slider is off.
  const single = low >= max;
  const off = locked || count === null || count === 0 || single;
  const total = (
    <span className={b.sizeOf}>
      / {count === null ? "–" : format.number(count)}
    </span>
  );

  return (
    <div className={`${b.row} ${b.sizeRow} ${locked ? b.rowOff : ""}`}>
      <label htmlFor={id} className={b.label}>
        {t("study.board.size")}
      </label>
      <span className={b.sliderField} data-focus-field>
        <input
          id={id}
          type="range"
          className={b.slider}
          min={single ? max - 1 : low}
          max={max}
          value={size}
          aria-disabled={off}
          aria-valuetext={
            count === null
              ? String(size)
              : t("study.count", { n: size, total: count })
          }
          onChange={(e) => {
            if (!off) {
              onSize(e.target.valueAsNumber);
            }
          }}
        />
      </span>
      <span className={b.sizeValue} aria-hidden="true">
        <span>
          {format.number(size)}
          {total}
        </span>
        {/* Unseen: the greatest size's room, so the slider keeps its width as it moves. */}
        <span className={b.sizeRoom}>
          {format.number(max)}
          {total}
        </span>
      </span>
    </div>
  );
}
