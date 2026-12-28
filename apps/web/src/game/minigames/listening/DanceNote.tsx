import { RULES } from "@fluency-arcade/core/config/game";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { useTranslations } from "next-intl";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import d from "./danceOff.module.css";

/**
 * The line under the answer row: blank until the round is answered, so the
 * row never moves (#872), then RIGHT with its points (times the combo), or
 * MISS (LATE when the note got there first) with the right answer.
 */
export function DanceNote({ state }: { state: DuelState }) {
  const t = useTranslations();

  const { phase, outcome, round, combo } = state;

  if (phase !== "resolving" || !outcome) {
    return <p className={d.note}>{"\u00A0"}</p>;
  }

  if (outcome.loser === "rival") {
    return (
      <p className={d.note} role="status">
        <span className={`${d.noteLabel} ${d.noteRight}`}>
          {t("danceOff.right")}
        </span>
        {" · "}
        {t("danceOff.points", {
          base: RULES.pointsPerHit * round.tier,
          combo: Math.min(combo, RULES.comboCap),
        })}
      </p>
    );
  }

  return (
    <p className={d.note} role="status">
      <span className={`${d.noteLabel} ${d.noteMiss}`}>
        {outcome.reason === "timeout" ? t("danceOff.late") : t("danceOff.miss")}
      </span>
      {" · "}
      {t("danceOff.itWas")}{" "}
      <LangSpan t={round.reveal} className={d.noteRight} />
    </p>
  );
}
