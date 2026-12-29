import { Pressable, StyleSheet } from "react-native";
import { useTranslations } from "use-intl";

import { pressedProps } from "@/lib/ariaProps";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors } from "@/theme/theme";

import { Speaker } from "./Speaker";

const SIDE = 44;

/** A row's speaker, which says its `text` (the daily's learn screen, MEET 5 WORDS): white, and lit while it is being said. */
export function SayButton({
  text,
  saying,
  onSay,
}: {
  text: string;
  saying: boolean;
  onSay: () => void;
}) {
  const t = useTranslations();
  const { slop } = useAnswerSizes();
  const wide = useWide();
  // The website keeps it this size at every step.
  const side = SIDE / (wide?.s ?? 1);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("daily.learn.sayAria", { text })}
      {...pressedProps(saying)}
      hitSlop={slop}
      onPress={onSay}
      style={({ pressed }) => [
        styles.speaker,
        { width: side, height: side },
        (saying || pressed) && styles.speakerLit,
      ]}
    >
      <Speaker
        on
        color={colors.ink}
        px={wide ? 2 / wide.s : undefined}
        waveColor={saying ? colors.ink : colors.accent}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  speaker: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  speakerLit: { backgroundColor: colors.accent },
});
