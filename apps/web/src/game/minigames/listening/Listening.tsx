import { danceOffSounds } from "@fluency-arcade/core/features/sound/arcadeDuelSounds";
import {
  danceHowToSteps,
  danceOffRules,
} from "@fluency-arcade/core/game/minigames/listening/danceOffRounds";
import { sampleWord } from "@fluency-arcade/core/game/minigames/listening/listeningRounds";
import { HAS_CONTENT } from "@fluency-arcade/core/game/minigames/shared/content";
import { type LangText, targetText } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";

import { HowToStep } from "@/components/HowToParts";

import { wordBreakStyle } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import { ListenIcon } from "../../../components/icons/ListenIcon";
import type { Minigame, ShowcaseProps } from "../../types";
import { DanceLaneStep } from "./DanceLane";
import { DanceOffResult } from "./DanceOffResult";
import { ListeningPlayArea } from "./ListeningPlayArea";

import styles from "./listening.module.css";

/** A sample answer on a tile: a word's meaning to pick, or a word of the sentence to build. */
function SampleBox({ text, className }: { text: LangText; className: string }) {
  return (
    <span
      className={className}
      lang={text.lang}
      dir={text.dir}
      style={wordBreakStyle(text)}
    >
      {text.text}
    </span>
  );
}

/** HOW TO PLAY at the chosen difficulty (#1250): what is said, once at HARD, and how it is answered. */
function ListeningHowTo({ pack, opts }: ShowcaseProps) {
  const t = useTranslations();
  const [heard, answer, beat] = danceHowToSteps(pack, opts);
  const sample = danceOffRules.sampleRound(pack, opts);
  // A built sentence's tile is the sample word; a picked word's, its meaning.
  const tile =
    sample.promptKind === "gap"
      ? targetText(pack.meta.target, sampleWord(pack))
      : sample.reveal;

  return (
    <>
      <HowToStep
        n={1}
        text={t(heard)}
        visual={<ListenIcon saying className={styles.stepSpeaker} />}
      />
      <HowToStep
        n={2}
        text={t(answer)}
        visual={<SampleBox text={tile} className={styles.stepTile} />}
      />
      <HowToStep
        n={3}
        text={t(beat)}
        visual={<DanceLaneStep className={styles.stepLane} />}
      />
    </>
  );
}

export const listening: Minigame = {
  ...danceOffRules,
  // Always hear the target word or sentence; the difficulty sets how it is answered (#1250).
  usesDirection: false,
  usesDifficulty: true,
  hasContent: HAS_CONTENT.listening,
  PlayArea: ListeningPlayArea,
  // Played as Dance-off on the web (#827).
  arcade: { Result: DanceOffResult, sounds: danceOffSounds },
  HowTo: ListeningHowTo,
};
