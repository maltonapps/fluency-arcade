import type { ProgressSquare } from "@fluency-arcade/core/game/progressSquares";
import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";

import s from "./training.module.css";

const PART_CLASS: Record<ProgressSquare, string | undefined> = {
  right: s.right,
  missed: s.missed,
  now: s.now,
  toCome: undefined,
};

/** A set's words as one bar, a part for each: right, missed, being asked or still to come. */
export function TrainingBar({
  parts,
  className = "",
}: {
  parts: ProgressSquare[];
  className?: string;
}) {
  const t = useTranslations();

  return (
    <span
      role="img"
      aria-label={t("daily.rightAria", {
        n: parts.filter((p) => p === "right").length,
        total: parts.length,
      })}
      className={`${s.bar} ${className}`}
      // Many words leave less room between them.
      style={{ "--parts": parts.length } as CSSProperties}
    >
      {parts.map((part, i) => (
        <span key={i} className={PART_CLASS[part]} />
      ))}
    </span>
  );
}
