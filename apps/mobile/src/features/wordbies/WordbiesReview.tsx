import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import {
  gotThrough,
  knockedOut,
} from "@fluency-arcade/core/features/wordbies/wordbiesRecord";
import type { PlayedRound } from "@fluency-arcade/core/game/types";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import {
  MarkLine,
  ReviewFold,
  ReviewHeading,
} from "@/features/duel/ReviewParts";
import { colors } from "@/theme/theme";

/** An answer's line height. */
const ANSWER_LINE = 29;

/** Words, each with a tick beside its answer: the cross stays for what was answered (round 68). */
function WordRows({ rounds }: { rounds: PlayedRound[] }) {
  return (
    <>
      {/* Index keys: the list is fixed at game over. */}
      {rounds.map(({ round }, i) => (
        <View key={i} style={styles.row}>
          <LangText t={round.prompt} style={styles.asked} />
          <MarkLine mark="tick" lineHeight={ANSWER_LINE}>
            <LangText t={round.reveal} style={styles.answer} />
          </MarkLine>
        </View>
      ))}
    </>
  );
}

/** The words that reached Stik, then the ones knocked out, folded until the player opens them. */
export function WordbiesReview({ state }: { state: WordbiesState }) {
  const t = useTranslations();
  const misses = gotThrough(state);
  const knocked = knockedOut(state);

  return (
    <View>
      <ReviewHeading>
        {t("wordbies.gotThrough", { n: misses.length })}
      </ReviewHeading>
      <WordRows rounds={misses} />
      {knocked.length > 0 && (
        <ReviewFold heading={t("wordbies.knockedOut", { n: knocked.length })}>
          <WordRows rounds={knocked} />
        </ReviewFold>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 4,
    paddingVertical: 12,
    borderTopWidth: 4,
    borderColor: colors.track,
  },
  // What was asked lines up with the answer beside the mark.
  asked: { paddingLeft: 22, fontSize: 17, lineHeight: 22, color: colors.muted },
  answer: {
    flex: 1,
    fontSize: 22,
    lineHeight: ANSWER_LINE,
    color: colors.ink,
  },
});
