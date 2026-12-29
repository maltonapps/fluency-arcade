import type { Miss } from "@fluency-arcade/core/game/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts } from "@/theme/theme";

/**
 * DAILY DONE's TO REVIEW (round 46, option B, R46BPhone): each item missed
 * as one plain row under a light rule, what was asked → the answer, and the
 * player's answer struck out or TOO SLOW at the far end.
 */
export function DailyReview({ misses }: { misses: Miss[] }) {
  const t = useTranslations();
  const wide = useWide();
  const rule = wide && { borderTopWidth: BORDER / wide.s };

  return (
    <View>
      <Text
        accessibilityRole="header"
        style={[styles.heading, wide && wideStyles.heading]}
      >
        {t("toReview")}
      </Text>
      <View style={[styles.list, rule]}>
        {/* Index keys: the list is fixed while shown. */}
        {misses.map((miss, i) => (
          <MissRow key={i} miss={miss} />
        ))}
      </View>
    </View>
  );
}

function MissRow({ miss }: { miss: Miss }) {
  const t = useTranslations();
  const { round } = miss;
  const wide = useWide();

  return (
    <View
      style={[
        styles.row,
        wide && [wideStyles.row, { borderBottomWidth: BORDER / wide.s }],
      ]}
    >
      <LangText
        t={round.prompt}
        style={[styles.asked, wide && wideStyles.asked]}
      />
      <Text aria-hidden style={[styles.arrow, wide && wideStyles.small]}>
        →
      </Text>
      <LangText
        t={round.reveal}
        style={[styles.answer, wide && wideStyles.answer]}
      />
      {miss.reason === "timeout" ? (
        <Text style={[styles.what, styles.slow, wide && wideStyles.small]}>
          {t("tooSlowShort")}
        </Text>
      ) : (
        miss.given != null &&
        miss.given !== "" && (
          <LangText
            t={{
              text: miss.given,
              lang: round.answerLang.code,
              dir: round.answerLang.dir,
            }}
            accessibilityLabel={`${t("youAnswered")} ${miss.given}`}
            style={[styles.what, styles.given, wide && wideStyles.small]}
          />
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    marginBottom: 8,
    fontFamily: fonts.pixelBold,
    fontSize: 13,
    letterSpacing: 2,
    color: colors.muted,
  },
  list: { borderTopWidth: BORDER, borderColor: colors.strip },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    columnGap: 12,
    rowGap: 4,
    paddingHorizontal: 2,
    paddingVertical: 12,
    borderBottomWidth: BORDER,
    borderColor: colors.strip,
  },
  asked: { flexShrink: 1, fontSize: 22, color: colors.ink },
  arrow: { fontFamily: fonts.pixel, fontSize: 13, color: colors.muted },
  answer: { flexShrink: 1, fontSize: 20, color: colors.ink },
  // What the player did, at the row's far end.
  what: { marginStart: "auto" },
  slow: { fontFamily: fonts.pixel, fontSize: 13, color: colors.muted },
  given: {
    fontSize: 13,
    color: colors.wrongInk,
    textDecorationLine: "line-through",
  },
});

/** The desktop sizes over `styles`. */
const wideStyles = StyleSheet.create({
  heading: { marginBottom: 8.5, fontSize: 11.5 },
  row: { columnGap: 8.5, paddingHorizontal: 3, paddingVertical: 11.5 },
  asked: { fontSize: 20, lineHeight: 22 },
  answer: { fontSize: 18.5, lineHeight: 20.35 },
  // The arrow, and what the player did.
  small: { fontSize: 11.5 },
});
