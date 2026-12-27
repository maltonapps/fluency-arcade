import { practiseLink } from "@fluency-arcade/core/features/wordbook/practise";
import { useFocusEffect, useRouter } from "expo-router";
import { StyleSheet } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { useSettings } from "@/features/settings/SettingsProvider";
import { useInFlight } from "@/lib/useInFlight";
import { colors, pixelShadow } from "@/theme/theme";

import type { Counts } from "./CountTiles";

/** Makes its 44dp touch area Android's 48dp. */
const HIT_SLOP = 2;

/**
 * PRACTISE, as the web's (round 79, option A): opens study mode's options
 * board, on DUE with anything due, else on NEW WORDS (`practiseLink`).
 * `loaded` null is the skeleton's, which opens nothing.
 */
export function Practise({ loaded }: { loaded: Counts | null }) {
  const t = useTranslations();
  const router = useRouter();
  const { setStudyDirection, setStudyBoth } = useSettings();
  // One push a press: a double tap would open study mode twice.
  const opening = useInFlight<true>();

  // Back on the Wordbook, PRACTISE opens study mode again.
  useFocusEffect(opening.stop);

  return (
    <PixelButton
      label={t("wordbook.focus.practise")}
      hitSlop={HIT_SLOP}
      onPress={() => {
        if (!loaded || !opening.start(true)) {
          return;
        }

        const { deck, handOff } = practiseLink(loaded.pack, loaded.due);

        if (handOff) {
          if (handOff.direction) {
            setStudyDirection(handOff.direction);
          }

          setStudyBoth(handOff.both);
        }

        router.push({ pathname: "/study/session", params: { deck } });
      }}
      style={styles.practise}
      labelStyle={styles.label}
    />
  );
}

const styles = StyleSheet.create({
  practise: {
    flexShrink: 0,
    paddingHorizontal: 16,
    paddingVertical: 0,
    backgroundColor: colors.board,
    borderWidth: 3,
    boxShadow: pixelShadow(4, colors.ink),
  },
  label: { fontSize: 14 },
});
