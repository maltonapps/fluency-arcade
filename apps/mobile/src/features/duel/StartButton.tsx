import { createContext, use } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { KeyTag } from "@/components/ui/KeyTag";
import { PixelButton } from "@/components/ui/PixelButton";
import { useWide } from "@/lib/WideScreen";
import { colors, pixelShadow } from "@/theme/theme";

import { useStartFocus } from "./useStartFocus";

/** True while START must wait for the Wordbook an arcade game deals from (the web's `StartHeld`, #1425): it shows but can't be pressed. */
export const StartHeld = createContext(false);

/** The ready screen's START, in a duel's board and an arcade game's ready layer alike. */
export function StartButton({ onPress }: { onPress: () => void }) {
  const t = useTranslations();
  const held = use(StartHeld);
  const wide = useWide();
  const ref = useStartFocus(onPress, held);

  return (
    <View>
      <PixelButton
        ref={ref}
        label={t("start")}
        onPress={onPress}
        disabled={held}
        style={[styles.start, wide && styles.wideStart]}
        labelStyle={[styles.startLabel, wide && styles.wideLabel]}
      />
      <KeyTag name={t("readyChips.enterKey")} offset={8} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Not full-width: the button is as wide as its word needs.
  start: { minWidth: 180, minHeight: 60 },
  startLabel: { fontSize: 28, letterSpacing: 3 },
  // The website's desktop START.
  wideStart: {
    minWidth: 260,
    paddingVertical: 16,
    paddingHorizontal: 36,
    boxShadow: pixelShadow(6, colors.ink),
  },
  wideLabel: { fontSize: 44, lineHeight: 52, letterSpacing: 4 },
});
