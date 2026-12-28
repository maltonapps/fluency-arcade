import {
  matchPool,
  sampleBoard,
} from "@fluency-arcade/core/game/minigames/matching-pairs/matchingPairsRounds";
import type { MatchBoard } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";

import { HowToStep, PreviewFuse } from "@/components/HowToParts";

import { wordBreakStyle } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import type { ShowcaseProps } from "../../types";

import tm from "@/components/title.module.css";

/** The board on the ready screen and in the card previews: the pack's first words, in order. */
function sampleMatchBoard(
  pack: ShowcaseProps["pack"],
  opts: ShowcaseProps["opts"],
): MatchBoard {
  return sampleBoard(pack, matchPool(pack, opts));
}

export function MatchingPairsHowTo({ pack, opts }: ShowcaseProps) {
  const t = useTranslations();

  const [a, b] = sampleMatchBoard(pack, opts).pairs;

  return (
    <>
      <HowToStep
        n={1}
        text={t("minigameInfo.matching-pairs.steps.0")}
        visual={
          <span
            lang={a.word.lang}
            dir={a.word.dir}
            style={wordBreakStyle(a.word)}
            className={tm.stepChip}
          >
            {a.word.text}
          </span>
        }
      />
      <HowToStep
        n={2}
        text={t("minigameInfo.matching-pairs.steps.1")}
        visual={[a, b].map((p) => (
          <span
            key={p.itemId}
            lang={p.meaning.lang}
            dir={p.meaning.dir}
            style={wordBreakStyle(p.meaning)}
            className={`${tm.stepChip} ${p === a ? tm.stepChipOn : ""}`}
          >
            {p.meaning.text}
          </span>
        ))}
      />
      <HowToStep
        n={3}
        text={t("minigameInfo.matching-pairs.steps.2")}
        visual={<PreviewFuse lit={9} />}
      />
    </>
  );
}
