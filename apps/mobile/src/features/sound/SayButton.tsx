import { Pressable, StyleSheet } from "react-native";
import { useTranslations } from "use-intl";

import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { BORDER, colors } from "@/theme/theme";

import { Speaker } from "./Speaker";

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

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("daily.learn.sayAria", { text })}
      aria-selected={saying}
      hitSlop={slop}
      onPress={onSay}
      style={({ pressed }) => [
        styles.speaker,
        (saying || pressed) && styles.speakerLit,
      ]}
    >
      <Speaker
        on
        color={colors.ink}
        waveColor={saying ? colors.ink : colors.accent}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  speaker: {
    alignItems: "center",
    justifyContent: "center",
    width: 44,
    height: 44,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
  },
  speakerLit: { backgroundColor: colors.accent },
});
