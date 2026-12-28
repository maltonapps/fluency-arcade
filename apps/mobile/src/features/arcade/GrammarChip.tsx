import { langText } from "@fluency-arcade/core/game/types";
import type {
  GrammarItem,
  LanguagePack,
} from "@fluency-arcade/core/packs/types";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { usePlaySound } from "@/features/sound/usePlaySound";
import { colors, fonts, pixelShadow } from "@/theme/theme";

/**
 * The grammar point a PLAY link chose (the website's `GrammarChip`, #1031),
 * under the ready screen's row and out of its flow, so nothing moves as its
 * × goes back to the player's own settings.
 */
export function GrammarChip({
  pack,
  point,
  onClear,
}: {
  pack: LanguagePack;
  point: GrammarItem;
  onClear: () => void;
}) {
  const t = useTranslations();
  const playSound = usePlaySound();

  return (
    <View pointerEvents="box-none" style={styles.slot}>
      <View style={styles.chip}>
        <LangText
          t={langText(pack.meta.target, point.target)}
          style={styles.form}
        />
        <LangText
          t={langText(pack.meta.base, point.base.toUpperCase())}
          style={styles.name}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("readyChips.grammarClear", {
            form: point.target,
            name: point.base,
          })}
          onPress={() => {
            playSound("click");
            onClear();
          }}
          style={styles.clear}
        >
          <Text style={styles.clearMark}>×</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Wider than the row, so a long point has room.
  slot: {
    position: "absolute",
    top: "100%",
    left: -60,
    right: -60,
    alignItems: "center",
    paddingTop: 12,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    maxWidth: "100%",
    minHeight: 46,
    paddingLeft: 10,
    backgroundColor: colors.board,
    borderWidth: 3,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, colors.ink),
  },
  form: { flexShrink: 1, maxWidth: "50%", fontSize: 18, color: colors.ink },
  name: { flexShrink: 1, fontSize: 18, color: colors.ink },
  clear: {
    alignItems: "center",
    justifyContent: "center",
    width: 44,
    minHeight: 44,
  },
  clearMark: { fontFamily: fonts.pixelBold, fontSize: 24, color: colors.ink },
});
