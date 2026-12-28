import { AVALANCHE } from "@fluency-arcade/core/config/game";
import { ROAD_SIGNS } from "@fluency-arcade/core/config/roadSigns";
import {
  wordbiesHowToSteps,
  wordbiesMode,
} from "@fluency-arcade/core/features/wordbies/wordbiesMode";
import { danceHowToSteps } from "@fluency-arcade/core/game/minigames/listening/danceOffRounds";
import { ticketHowToSteps } from "@fluency-arcade/core/game/minigames/numbers/ticketOffice";
import type { MinigameOptions } from "@fluency-arcade/core/game/types";
import type {
  GrammarItem,
  LanguagePack,
} from "@fluency-arcade/core/packs/types";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";

import { useSettings } from "@/features/settings/SettingsProvider";

import { GrammarChip } from "./GrammarChip";
import { ReadyChips } from "./ReadyChips";
import { useDifficultyChip, useLanguageChip } from "./useChips";

/** Avalanche run's three how-to steps, by index. */
const STEP_INDEXES = [0, 1, 2] as const;

/** Avalanche run's row: difficulty and, from a PLAY link, its grammar `point`; it plays sentences only (#1218), from the arcade's words (#1247). Its HOW TO PLAY is the web's. */
export function RaceChips({
  pack,
  point,
}: {
  pack: LanguagePack;
  point: GrammarItem | undefined;
}) {
  const t = useTranslations();
  const router = useRouter();

  return (
    <ReadyChips
      difficulty={useDifficultyChip("typing-race")}
      steps={STEP_INDEXES.map((i) => t(`minigameInfo.typing-race.steps.${i}`))}
      rules={[
        // The rule names the time between the run's checkpoints.
        t("minigameInfo.typing-race.rule", {
          seconds: AVALANCHE.checkpointEveryMs / 1000,
        }),
      ]}
      chosen={
        point && (
          <GrammarChip
            pack={pack}
            point={point}
            onClear={() => router.setParams({ grammar: undefined })}
          />
        )
      }
    />
  );
}

/**
 * Dance-off's row: difficulty, which sets how it is played (#1251). Its HOW TO PLAY is the web's steps at that difficulty (`opts`),
 * with the app's rule, which has no keys.
 */
export function ListeningChips({
  pack,
  opts,
}: {
  pack: LanguagePack;
  opts: MinigameOptions;
}) {
  const t = useTranslations();

  return (
    <ReadyChips
      difficulty={useDifficultyChip("listening")}
      steps={danceHowToSteps(pack, opts).map((key) => t(key))}
      rules={[t("danceOff.appRule")]}
    />
  );
}

/**
 * Ticket office's row: difficulty, which sets how it is answered (#1248).
 * Its HOW TO PLAY is the web's steps at that difficulty,
 * with the app's rule, which has no keys.
 */
export function NumbersChips() {
  const t = useTranslations();
  const difficulty = useSettings().difficultyFor("numbers");

  return (
    <ReadyChips
      difficulty={useDifficultyChip("numbers")}
      steps={ticketHowToSteps(difficulty).map((key) => t(key))}
      rules={[t("numbers.appRule")]}
    />
  );
}

/**
 * Wordbies' row: difficulty, which sets how it is played, and the language
 * answered in (#1253). Its HOW TO PLAY is the web's steps at that
 * difficulty, in words: the app's steps have no pictures.
 */
export function WordbiesChips({ pack }: { pack: LanguagePack }) {
  const t = useTranslations();
  const difficulty = useSettings().difficultyFor("wordbies");

  return (
    <ReadyChips
      difficulty={useDifficultyChip("wordbies")}
      language={useLanguageChip(pack)}
      steps={wordbiesHowToSteps(wordbiesMode(difficulty)).map((key) => t(key))}
      rules={[t("wordbies.howTo.rule")]}
    />
  );
}

/** Red pen's row (#1453): difficulty, which sets whether a sentence can be right and whether the word is fixed too. Its HOW TO PLAY is the web's steps at that difficulty, in words. */
export function PenChips() {
  const t = useTranslations();
  const difficulty = useSettings().difficultyFor("red-pen");

  return (
    <ReadyChips
      difficulty={useDifficultyChip("red-pen")}
      steps={[
        t("redPen.howTo.stepRead"),
        t(
          difficulty === "easy"
            ? "redPen.howTo.stepTapEasy"
            : "redPen.howTo.stepTap",
        ),
        ...(difficulty === "hard" ? [t("redPen.howTo.stepFix")] : []),
      ]}
      rules={[t("redPen.howTo.rule")]}
    />
  );
}

/** Road signs' row (#1452): difficulty, which sets the sign time and whether two signs pass. Its HOW TO PLAY is the web's steps and rule at that difficulty, in words. */
export function SignChips() {
  const t = useTranslations();
  const two = ROAD_SIGNS.signs[useSettings().difficultyFor("road-signs")] > 1;

  return (
    <ReadyChips
      difficulty={useDifficultyChip("road-signs")}
      steps={[
        t(two ? "roadSigns.howTo.stepReadHard" : "roadSigns.howTo.stepRead"),
        t(two ? "roadSigns.howTo.stepPickHard" : "roadSigns.howTo.stepPick"),
        t("roadSigns.howTo.stepFaster"),
      ]}
      rules={[t(two ? "roadSigns.howTo.ruleHard" : "roadSigns.howTo.rule")]}
    />
  );
}
