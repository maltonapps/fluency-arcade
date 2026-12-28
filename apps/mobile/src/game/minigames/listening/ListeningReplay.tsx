import type { LangText as LangTextValue } from "@fluency-arcade/core/game/types";
import { Pressable, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { useAnswerSizes } from "@/lib/useAnswerSizes";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

import { ListenIcon } from "./ListenIcon";
import { SlowerIcon } from "./SlowerIcon";

/**
 * REPLAY, which says it again (yellow while Boom calls), beside SLOWER,
 * which says it again slower: square icons as tall as a tile, named for
 * screen readers (#1306, the web's #1305); at HARD (`saidOnce`, #1250) both
 * stay in place, greyed, and do nothing. With no voice for the language,
 * the prompt is written in their place, so the round can still be played.
 * `live`: they work only while it runs. `folded` (Ticket office with the
 * keyboard up, round 74): beside the answer box, the written prompt on a
 * line of its own over it. `replayAria` names what REPLAY says again, the
 * word unless told.
 */
export function ListeningReplay({
  prompt,
  speaking,
  voiceless,
  live,
  saidOnce = false,
  say,
  saySlower,
  folded = false,
  replayAria,
}: {
  prompt: LangTextValue;
  speaking: boolean;
  voiceless: boolean;
  live: boolean;
  saidOnce?: boolean;
  say: () => void;
  saySlower: () => void;
  folded?: boolean;
  replayAria?: string;
}) {
  const t = useTranslations();
  const { tap, gap, slop, slopRoom } = useAnswerSizes();
  const canSay = live && !voiceless && !saidOnce;
  const square = { width: tap, height: tap };

  if (voiceless) {
    return (
      <View
        style={[
          styles.button,
          { minHeight: tap },
          folded ? styles.ownLine : styles.voiceless,
        ]}
      >
        <LangText t={prompt} numberOfLines={2} style={styles.writtenPrompt} />
      </View>
    );
  }

  return (
    <View style={[styles.row, slopRoom, { gap }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={replayAria ?? t("listening.replayAria")}
        aria-disabled={!canSay}
        disabled={!canSay}
        onPress={say}
        hitSlop={slop}
        style={({ pressed }) => [
          styles.button,
          square,
          speaking && !saidOnce && styles.saying,
          saidOnce && styles.saidOnce,
          pressed && styles.pressed,
        ]}
      >
        <ListenIcon saying={speaking} px={2} color={colors.ink} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("listening.slowerAria")}
        aria-disabled={!canSay}
        disabled={!canSay}
        onPress={saySlower}
        hitSlop={slop}
        style={({ pressed }) => [
          styles.button,
          square,
          saidOnce && styles.saidOnce,
          pressed && styles.pressed,
        ]}
      >
        <SlowerIcon px={2} color={colors.ink} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row" },
  button: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  // While Boom calls.
  saying: { backgroundColor: colors.accent },
  // HARD: as faded as the controls before the first round.
  saidOnce: { opacity: 0.45 },
  pressed: { transform: [{ translateX: 2 }, { translateY: 2 }] },
  voiceless: { flex: 1 },
  // Folded, the written prompt takes the whole line over the box.
  ownLine: { width: "100%" },
  // Across the row, wrapping: no fit-to-size in a box sized to its text (#1118).
  writtenPrompt: {
    flex: 1,
    fontSize: 20,
    lineHeight: 24,
    color: colors.ink,
    textAlign: "center",
  },
});
