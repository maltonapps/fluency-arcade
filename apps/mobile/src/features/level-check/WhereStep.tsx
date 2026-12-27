import {
  type Band,
  WHERE_ANSWERS,
  type WhereAnswer,
} from "@fluency-arcade/core/features/level-check/levelCheck";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";

import { AnswerTile, tileStyles } from "./AnswerTile";
import { levelStyles } from "./levelStyles";

const ANSWERS = Object.keys(WHERE_ANSWERS) as WhereAnswer[];

/**
 * WHERE ARE YOU? (board Lv59BPhone, first screen): four tiles in a 2 × 2
 * radio group, A FEW BASICS picked at first so a quick CONTINUE still
 * checks, then CONTINUE.
 */
export function WhereStep({
  pack,
  where,
  onPick,
  onContinue,
}: {
  pack: PackShell;
  where: WhereAnswer;
  onPick: (where: WhereAnswer) => void;
  onContinue: (band: Band | null) => void;
}) {
  const t = useTranslations();
  const { name } = pack.meta.target;

  return (
    <>
      <Text
        accessibilityRole="header"
        style={[levelStyles.heading, levelStyles.screenHeading]}
      >
        {t("levelCheck.whereHeading", { language: name.toUpperCase() })}
      </Text>
      <View
        accessibilityRole="radiogroup"
        accessibilityLabel={t("levelCheck.whereLabel", { language: name })}
        style={tileStyles.tiles}
      >
        {ANSWERS.map((w, i) => (
          <AnswerTile
            key={w}
            on={w === where}
            // Each answer lights one more bar: how much of the language it knows.
            bars={ANSWERS.length}
            lit={i + 1}
            name={t(`levelCheck.where.${w}.name`)}
            line={t(`levelCheck.where.${w}.line`)}
            onPick={() => onPick(w)}
          />
        ))}
      </View>
      <PixelButton
        label={t("levelCheck.continue")}
        onPress={() => onContinue(WHERE_ANSWERS[where])}
        style={[levelStyles.go, tileStyles.go]}
        labelStyle={levelStyles.goLabel}
      />
    </>
  );
}
