import { samplePenRound } from "@fluency-arcade/core/features/red-pen/redPenRounds";
import type { Difficulty } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { HowToStep } from "@/components/HowToParts";

import { PenPicture } from "@fluency-arcade/web-ui/features/red-pen/PenPicture.tsx";

import tm from "@/components/title.module.css";

/**
 * Red pen's HOW TO PLAY steps, drawn with the board's tiles and the pack's
 * sample sentence: the sentence, its wrong word ringed (EASY's step says
 * nothing of ALL GOOD, which it doesn't have), and on HARD the fix picked
 * from the gap's three options.
 */
export function RedPenSteps({
  pack,
  difficulty,
}: {
  pack: LanguagePack;
  difficulty: Difficulty;
}) {
  const t = useTranslations();
  const round = samplePenRound(pack, difficulty);
  const { pen, prompt } = round;

  return (
    <>
      <HowToStep
        n={1}
        text={t("redPen.howTo.stepRead")}
        visual={<PenPicture round={round} />}
      />
      <HowToStep
        n={2}
        text={
          pen?.allGood
            ? t("redPen.howTo.stepTap")
            : t("redPen.howTo.stepTapEasy")
        }
        visual={<PenPicture round={round} ringed />}
      />
      {pen?.fix && (
        <HowToStep
          n={3}
          text={t("redPen.howTo.stepFix")}
          visual={(round.options ?? []).map((o) => (
            <span
              key={o}
              lang={prompt.lang}
              dir={prompt.dir}
              className={`${tm.stepChip} ${round.accepted.includes(o) ? tm.stepChipOn : ""}`}
            >
              {o}
            </span>
          ))}
        />
      )}
    </>
  );
}
