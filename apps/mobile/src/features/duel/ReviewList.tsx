import { reviewAsked } from "@fluency-arcade/core/game/duel";
import type { Miss, Round } from "@fluency-arcade/core/game/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { colors, fonts } from "@/theme/theme";

import { MarkLine, MissLine, ReviewHeading } from "./ReviewParts";

/** The accepted answer's line height. */
const ANSWER_LINE = 31;

/** The rounds lost, each as what was asked, the accepted answer and what the player did. */
export function ReviewList({ misses }: { misses: Miss[] }) {
  const t = useTranslations();

  return (
    <View>
      <ReviewHeading>{t("toReview")}</ReviewHeading>
      {/* Index keys: the list is fixed while shown. */}
      {misses.map((miss, i) => (
        <MissRow key={i} miss={miss} />
      ))}
    </View>
  );
}

function MissRow({ miss }: { miss: Miss }) {
  const { round } = miss;
  const asked = reviewAsked(round);

  return (
    <View style={styles.row}>
      {asked && <LangText t={asked} style={styles.asked} />}
      <MarkLine mark="tick" lineHeight={ANSWER_LINE}>
        <Answer round={round} />
      </MarkLine>
      <MissLine miss={miss} />
    </View>
  );
}

/** The accepted answer; a gap round's is its whole sentence with the missing piece marked. */
function Answer({ round }: { round: Round }) {
  if (!round.gap) {
    return <LangText t={round.reveal} style={styles.answer} />;
  }

  return (
    <Text
      accessibilityLanguage={round.prompt.lang}
      style={[styles.answer, { writingDirection: round.prompt.dir }]}
    >
      {round.gap.before}
      <Text style={styles.piece}>{round.reveal.text}</Text>
      {round.gap.after}
    </Text>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 4,
    paddingVertical: 14,
    borderTopWidth: 4,
    borderColor: colors.track,
  },
  // What was asked lines up with the text beside the icons.
  asked: { paddingLeft: 22, fontSize: 17, lineHeight: 22, color: colors.muted },
  answer: {
    flex: 1,
    fontFamily: fonts.words,
    fontSize: 24,
    lineHeight: ANSWER_LINE,
    color: colors.ink,
  },
  piece: { backgroundColor: colors.player },
});
