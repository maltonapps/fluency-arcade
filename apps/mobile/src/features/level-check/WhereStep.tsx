import {
  type Band,
  WHERE_ANSWERS,
  type WhereAnswer,
} from "@fluency-arcade/core/features/level-check/levelCheck";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { type ComponentRef, useRef } from "react";
import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { onePress } from "@/lib/onePress";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useWide } from "@/lib/WideScreen";

import { AnswerTile, useTileStyles } from "./AnswerTile";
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
  asked,
  onPick,
  onContinue,
}: {
  pack: PackShell;
  where: WhereAnswer;
  /** CAN YOU READ …? came first: its CONTINUE sat in this one's place, and had the focus. */
  asked: boolean;
  onPick: (where: WhereAnswer) => void;
  onContinue: (band: Band | null) => void;
}) {
  const t = useTranslations();
  const { name } = pack.meta.target;
  const { tiles, go, heading } = useTileStyles();
  const group = useRef<ComponentRef<typeof View>>(null);
  const picked = useFirstFocus(useWide() !== null && asked);

  useArrowFocus(group);

  return (
    <>
      <Text
        accessibilityRole="header"
        style={[levelStyles.heading, levelStyles.screenHeading, heading]}
      >
        {t("levelCheck.whereHeading", { language: name.toUpperCase() })}
      </Text>
      <View
        ref={group}
        accessibilityRole="radiogroup"
        accessibilityLabel={t("levelCheck.whereLabel", { language: name })}
        style={tiles}
      >
        {ANSWERS.map((w, i) => (
          <AnswerTile
            key={w}
            ref={w === where ? picked : undefined}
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
        onPress={onePress(() => onContinue(WHERE_ANSWERS[where]))}
        style={[levelStyles.go, go]}
        labelStyle={levelStyles.goLabel}
      />
    </>
  );
}
