import {
  type AskedScript,
  FIRST_SCRIPT,
  SCRIPT_ANSWERS,
  type ScriptAnswer,
} from "@fluency-arcade/core/features/level-check/levelCheck";
import { langText } from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { type ComponentRef, useRef, useState } from "react";
import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { useArrowFocus } from "@/lib/useArrowFocus";

import { AnswerTile, pairHeight, useTileStyles } from "./AnswerTile";
import { levelStyles } from "./levelStyles";

const ANSWERS = Object.keys(SCRIPT_ANSWERS) as ScriptAnswer[];

/**
 * CAN YOU READ …? (#994, the web's #790), the first step on a pack not
 * written in latin letters: YES and NOT YET in WHERE ARE YOU?'s tiles, YES
 * picked at first, then CONTINUE.
 */
export function ScriptStep({
  pack,
  script,
  onContinue,
}: {
  pack: PackShell;
  script: AskedScript;
  onContinue: (answer: ScriptAnswer) => void;
}) {
  const t = useTranslations();
  const [answer, setAnswer] = useState<ScriptAnswer>(FIRST_SCRIPT);
  const { wide, tiles, go, heading } = useTileStyles();
  const group = useRef<ComponentRef<typeof View>>(null);
  const sample = t(`levelCheck.script.${script}.sample`);

  useArrowFocus(group);

  return (
    <>
      <Text
        accessibilityRole="header"
        style={[levelStyles.heading, levelStyles.screenHeading, heading]}
      >
        {t(`levelCheck.script.${script}.heading`)}
      </Text>
      <View
        ref={group}
        accessibilityRole="radiogroup"
        accessibilityLabel={t(`levelCheck.script.${script}.label`)}
        style={[tiles, pairHeight(wide)]}
      >
        {ANSWERS.map((a, i) => (
          <AnswerTile
            key={a}
            on={a === answer}
            // Both bars lit on YES, one on NOT YET, as WHERE ARE YOU?'s light more the further along.
            bars={ANSWERS.length}
            lit={ANSWERS.length - i}
            name={t(`levelCheck.scriptAnswers.${a}.name`)}
            line={t.rich(`levelCheck.scriptAnswers.${a}.line`, {
              sample,
              lang: () => <LangText t={langText(pack.meta.target, sample)} />,
            })}
            onPick={() => setAnswer(a)}
          />
        ))}
      </View>
      <PixelButton
        label={t("levelCheck.continue")}
        onPress={() => onContinue(answer)}
        style={[levelStyles.go, go]}
        labelStyle={levelStyles.goLabel}
      />
    </>
  );
}
