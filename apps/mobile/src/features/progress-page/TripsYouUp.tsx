import { focusKindName } from "@fluency-arcade/core/features/wordbook/focusKindName";
import type {
  WeakWay,
  WeakWayKind,
} from "@fluency-arcade/core/features/wordbook/weakWay";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { type Href, useFocusEffect, useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { boardStyles } from "@/features/wordbook/boardStyles";
import { useSpeaks } from "@/game/minigames/listening/useDeviceVoices";
import { useInFlight } from "@/lib/useInFlight";

import { findingsStyles } from "./findingsStyles";

/**
 * Where each weak way's PLAY opens, as the web's, and the game its label
 * names: each param is saved as the player's own setting. Typing opens
 * Wordbies on NORMAL, which is typed (#1253).
 */
const PLAY: Record<
  WeakWayKind,
  { href: Href; game: "wordbies" | "listening" | "study" }
> = {
  toTarget: {
    href: { pathname: "/wordbies", params: { direction: "toTarget" } },
    game: "wordbies",
  },
  toBase: {
    href: { pathname: "/wordbies", params: { direction: "toBase" } },
    game: "wordbies",
  },
  gap: {
    href: { pathname: "/study/session", params: { type: "gap-guard" } },
    game: "study",
  },
  listening: { href: "/play/listening", game: "listening" },
  typing: {
    href: { pathname: "/wordbies", params: { difficulty: "normal" } },
    game: "wordbies",
  },
};

/** TRIPS YOU UP, as the web's (#592, #1211): the weak way's name over its share right and the rest's, and PLAY into a game that practises it. */
export function TripsYouUp({
  pack,
  weak: { way, right, rest },
}: {
  pack: LanguagePack;
  weak: WeakWay;
}) {
  const t = useTranslations();
  const router = useRouter();
  const name =
    way === "listening" || way === "typing"
      ? t(`wordbook.focus.ways.${way}`)
      : focusKindName(way, pack, t);
  const { href, game } = PLAY[way];
  // Dance-off needs a voice, as on ARCADE: without one PLAY shows disabled.
  const speaks = useSpeaks(pack.meta.target.code);
  // One run a press: a double tap would push the game twice.
  const opening = useInFlight<true>();

  // Back on the Progress page, PLAY opens the game again.
  useFocusEffect(opening.stop);

  return (
    <View style={findingsStyles.part}>
      <Text accessibilityRole="header" style={boardStyles.caption}>
        {t("wordbook.focus.tripsTitle")}
      </Text>
      <View style={[findingsStyles.weakRow, findingsStyles.tripsRow]}>
        <View style={findingsStyles.weakTopic}>
          <Text numberOfLines={2} style={findingsStyles.weakName}>
            {name.toUpperCase()}
          </Text>
          <Text numberOfLines={2} style={findingsStyles.weakSolid}>
            {t(
              way === "typing"
                ? "wordbook.focus.tripsTyping"
                : "wordbook.focus.tripsRight",
              { right, rest },
            )}
          </Text>
        </View>
        <PixelButton
          label={t("wordbook.play")}
          accessibilityLabel={t(`wordbook.focus.tripsPlayAria.${game}`, {
            name: name.toLowerCase(),
          })}
          disabled={way === "listening" && !speaks}
          onPress={() => {
            if (opening.start(true)) {
              router.push(href);
            }
          }}
          style={[findingsStyles.action, styles.play]}
          labelStyle={findingsStyles.actionLabel}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  play: { flexShrink: 0, alignSelf: "center" },
});
