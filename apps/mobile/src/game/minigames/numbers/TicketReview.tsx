import { missedStudyIds } from "@fluency-arcade/core/features/study/studySets";
import { type DuelState, missesOf } from "@fluency-arcade/core/game/duel";
import {
  numberKindOf,
  shownGiven,
} from "@fluency-arcade/core/game/minigames/numbers/numberPrompts";
import type { PlayedRound } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { coachRounds } from "@/features/duel/accountSaves";
import {
  MarkLine,
  MissLine,
  ReviewFold,
  ReviewHeading,
} from "@/features/duel/ReviewParts";
import { colors, fonts } from "@/theme/theme";

/** The answer's line height. */
const ANSWER_LINE = 31;

/**
 * Rounds as review rows (round 68): the kind as a grey word before what the
 * traveller said, a tick and the answer, then on a miss what was typed or
 * picked, struck, or TOO SLOW.
 */
function TicketRows({ rounds }: { rounds: PlayedRound[] }) {
  const t = useTranslations();

  return (
    <>
      {/* Index keys: the list is fixed at game over. */}
      {rounds.map((played, i) => {
        const { round, reason } = played;

        return (
          <View key={i} style={styles.row}>
            <Text style={styles.asked}>
              <Text style={styles.kind}>
                {t(`numbers.kinds.${numberKindOf(round)}`)}
                {/* A nested text takes no margin: an em space, 12 points wide. */}
                {"\u2003"}
              </Text>
              <LangText t={round.prompt} />
            </Text>
            <MarkLine mark="tick" lineHeight={ANSWER_LINE}>
              <LangText t={round.reveal} style={styles.answer} />
            </MarkLine>
            {reason !== "correct" && (
              <MissLine
                miss={{ ...played, reason, given: shownGiven(played) }}
              />
            )}
          </View>
        );
      })}
    </>
  );
}

/** NO TICKET, the travellers who left without one, then SERVED folded away. */
function TicketReview({ rounds }: { rounds: PlayedRound[] }) {
  const t = useTranslations();
  const misses = missesOf(rounds);
  const served = rounds.filter((r) => r.reason === "correct");

  return (
    <View>
      <ReviewHeading>
        {t("numbers.noTicket", { n: misses.length })}
      </ReviewHeading>
      <TicketRows rounds={misses} />
      {served.length > 0 && (
        <ReviewFold heading={t("numbers.served", { n: served.length })}>
          <TicketRows rounds={served} />
        </ReviewFold>
      )}
    </View>
  );
}

/** Game over's `review` for Ticket office: its own list, none when every traveller was served, over the rounds the shared panel reads. */
export function ticketReview(state: DuelState, pack: LanguagePack) {
  const misses = missesOf(state.rounds);

  return {
    list: misses.length > 0 && <TicketReview rounds={state.rounds} />,
    itemIds: missedStudyIds(
      pack,
      misses.map((m) => m.round.itemId),
    ),
    rounds: coachRounds(state),
  };
}

const styles = StyleSheet.create({
  row: {
    gap: 4,
    paddingVertical: 14,
    borderTopWidth: 4,
    borderColor: colors.track,
  },
  // What was asked lines up with the text beside the marks.
  asked: { paddingLeft: 22, fontSize: 17, lineHeight: 22, color: colors.muted },
  kind: {
    fontFamily: fonts.pixelBold,
    fontSize: 12,
    letterSpacing: 1.5,
    color: colors.muted,
  },
  answer: {
    flex: 1,
    fontSize: 24,
    lineHeight: ANSWER_LINE,
    color: colors.ink,
  },
});
