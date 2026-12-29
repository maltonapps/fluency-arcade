import {
  firstRatings,
  type StudySession,
} from "@fluency-arcade/core/features/study/flashcards";
import { RATINGS } from "@fluency-arcade/core/game/fsrs/cardOf";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { onePress } from "@/lib/onePress";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { EndTallies } from "./EndTallies";
import { useSessionWide } from "./useSessionWide";

/**
 * The session end (board St58APhone): the cards studied, how many were
 * first rated each way (a bar and four tallies), when the AGAIN ones and
 * tomorrow's cards come back, then STUDY MORE (the next batch from the
 * same set and direction, once this one is sent) and BACK (to the options
 * board), side by side where both fit. On a desktop the keys start on STUDY
 * MORE, once it can be pressed.
 */
export function SessionEnd({
  session,
  setName,
  tomorrow,
  busy,
  onMore,
  onBack,
}: {
  session: StudySession;
  setName: string;
  tomorrow: number;
  busy: boolean;
  onMore: () => void;
  onBack: () => void;
}) {
  const t = useTranslations();
  const wide = useSessionWide() !== null;
  const more = useFirstFocus(useWide() !== null && !busy);
  const counts = firstRatings(session);
  const studied = RATINGS.reduce((sum, r) => sum + counts[r], 0);
  const line = [
    t("study.end.again", { n: counts.again }),
    t("study.end.tomorrow", { n: tomorrow }),
  ]
    .filter((l) => l !== "")
    .join(" ");

  return (
    <View style={[styles.end, wide && wideStyles.end]}>
      <Text
        accessibilityRole="header"
        style={[styles.title, wide && wideStyles.title]}
      >
        {t("study.end.title", { set: setName })}
      </Text>
      <View style={styles.count}>
        <Text style={[styles.countNumber, wide && wideStyles.countNumber]}>
          {studied}
        </Text>
        <Text style={[styles.words, wide && wideStyles.words]}>
          {t("study.end.studied", { n: studied })}
        </Text>
      </View>
      <EndTallies counts={counts} />
      {line !== "" && (
        <Text style={[styles.line, wide && wideStyles.line]}>{line}</Text>
      )}
      <View style={styles.actions}>
        <PixelButton
          ref={more}
          label={t("study.end.more")}
          disabled={busy}
          onPress={onePress(onMore)}
          style={wide && wideStyles.action}
          labelStyle={styles.actionLabel}
        />
        <PixelButton
          label={t("study.end.back")}
          onPress={onePress(onBack)}
          hoverStyle={styles.outlinedHover}
          style={[styles.outlined, wide && wideStyles.action]}
          labelStyle={styles.actionLabel}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  end: {
    gap: 16,
    padding: 18,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.accent,
    boxShadow: pixelShadow(8, colors.accent),
  },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 3,
    color: colors.ink,
  },
  line: { fontFamily: fonts.words, fontSize: 16, color: colors.ink },
  count: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: 12,
    minHeight: 48,
  },
  countNumber: {
    fontFamily: fonts.pixelBold,
    fontSize: 44,
    lineHeight: 48,
    color: colors.ink,
  },
  words: {
    flexShrink: 1,
    fontFamily: fonts.words,
    fontSize: 17,
    lineHeight: 24,
    color: colors.ink,
  },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  // STUDY N's size, so both fit side by side on a 411dp phone in every interface language.
  actionLabel: { fontSize: 18 },
  /** BACK, outlined in ink on the board beside STUDY MORE. */
  outlined: { backgroundColor: colors.white, borderColor: colors.ink },
  outlinedHover: { backgroundColor: colors.track },
});

/** The desktop sizes over `styles`. */
const wideStyles = StyleSheet.create({
  end: {
    width: 620,
    maxWidth: "100%",
    marginRight: 8,
    paddingVertical: 24,
    paddingHorizontal: 28,
  },
  title: { fontSize: 15 },
  countNumber: { fontSize: 64, lineHeight: 64 },
  words: { fontSize: 20 },
  line: { fontSize: 17, lineHeight: 23, color: colors.softInk },
  action: { minHeight: 52, paddingHorizontal: 26, paddingVertical: 0 },
});
