import { ROAD_SIGNS } from "@fluency-arcade/core/config/roadSigns";
import { sampleSign } from "@fluency-arcade/core/features/road-signs/signRounds";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { HowToStep } from "@/components/HowToParts";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import tm from "@/components/title.module.css";

import r from "./roadSigns.module.css";

/**
 * Road signs' HOW TO PLAY steps, drawn with the pack's first word: its
 * sign (HARD's step names both signs), its four answers by their keys, the right one
 * picked, and the sign time getting shorter.
 */
export function RoadSignsSteps({
  pack,
  difficulty,
}: {
  pack: LanguagePack;
  difficulty: Difficulty;
}) {
  const t = useTranslations();
  const round = sampleSign(pack);
  const two = ROAD_SIGNS.signs[difficulty] > 1;

  return (
    <>
      <HowToStep
        n={1}
        text={
          two
            ? t("roadSigns.howTo.stepReadHard")
            : t("roadSigns.howTo.stepRead")
        }
        visual={<LangSpan t={round.prompt} className={r.stepSign} />}
      />
      <HowToStep
        n={2}
        text={
          two
            ? t("roadSigns.howTo.stepPickHard")
            : t("roadSigns.howTo.stepPick")
        }
        visual={
          <span className={tm.stepChipsFour} aria-hidden="true">
            {(round.options ?? []).map((option, i) => (
              <span
                key={option}
                className={`${tm.stepChip} ${option === round.reveal.text ? tm.stepChipOn : ""}`}
              >
                {i + 1}
              </span>
            ))}
          </span>
        }
      />
      <HowToStep
        n={3}
        text={t("roadSigns.howTo.stepFaster")}
        visual={
          <span className={r.stepTimes} aria-hidden="true">
            <span className={r.stepBar} />
            <span className={r.stepBar} />
            <span className={r.stepBar} />
          </span>
        }
      />
    </>
  );
}
