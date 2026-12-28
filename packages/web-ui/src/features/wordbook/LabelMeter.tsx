import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";

import m from "./parts.module.css";

const SQUARE = { on: m.squareOn, warn: m.squareWarn, off: m.squareOff };

/** Each label's three-square meter (board Wb52List): DUE's last square red, NEW's all empty, SOLID's all full. */
const METER: Record<Label, readonly (keyof typeof SQUARE)[]> = {
  due: ["on", "on", "warn"],
  learning: ["on", "on", "off"],
  new: ["off", "off", "off"],
  solid: ["on", "on", "on"],
};

/** A label's three squares, as its group header, its PROGRESS count and its focus items show them. */
export function LabelMeter({ label }: { label: Label }) {
  return (
    <span className={m.labelMeter} aria-hidden="true">
      {METER[label].map((square, i) => (
        <span key={i} className={SQUARE[square]} />
      ))}
    </span>
  );
}
