import { createContext, use } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { KeyTag } from "@/components/ui/KeyTag";
import { PixelButton } from "@/components/ui/PixelButton";
import { useKeysShown } from "@/lib/useKeysShown";
import { colors, fonts } from "@/theme/theme";

import { useBoardStyles } from "./boardStyles";
import { useStartFocus } from "./useStartFocus";

/** True while START must wait for the Wordbook an arcade game deals from (the web's `StartHeld`, #1425): it shows but can't be pressed. */
export const StartHeld = createContext(false);

/** The ready screen's START: in an arcade game's ready layer with its key on a tag, in a duel's board (`hinted`) over OR PRESS ENTER, on a desktop alone. */
export function StartButton({
  onPress,
  hinted = false,
}: {
  onPress: () => void;
  hinted?: boolean;
}) {
  const t = useTranslations();
  const held = use(StartHeld);
  const board = useBoardStyles();
  const keysShown = useKeysShown();
  const ref = useStartFocus(onPress, held);

  return (
    <View style={styles.ready}>
      <PixelButton
        ref={ref}
        label={t("start")}
        onPress={onPress}
        disabled={held}
        style={[styles.start, board?.start]}
        labelStyle={[styles.startLabel, board?.startLabel]}
      />
      {!hinted && <KeyTag name={t("readyChips.enterKey")} offset={8} />}
      {hinted && keysShown && (
        <Text style={styles.hint}>{t("pressEnter")}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // Not full-width: the button is as wide as its word needs.
  start: { minWidth: 180, minHeight: 60 },
  startLabel: { fontSize: 28, letterSpacing: 3 },
  ready: { alignItems: "center", gap: 18 },
  hint: {
    fontFamily: fonts.pixel,
    fontSize: 14,
    letterSpacing: 1,
    color: colors.muted,
  },
});
