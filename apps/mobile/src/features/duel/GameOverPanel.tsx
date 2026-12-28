import {
  isUnsaved,
  type SavedGame,
  toldBest,
} from "@fluency-arcade/core/features/duel/gameSave";
import type { MissedFrom } from "@fluency-arcade/core/features/study/missedLink";
import { missedStudyIds } from "@fluency-arcade/core/features/study/studySets";
import { type DuelState, missesOf } from "@fluency-arcade/core/game/duel";
import type { MinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import { langText } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { GameOverCoach } from "@/features/coach/GameOverCoach";
import { coachRounds } from "@/features/duel/accountSaves";
import { useAnnounce } from "@/lib/useAnnounce";
import { colors, fonts } from "@/theme/theme";

import { GameOverStart } from "./GameOverStart";
import { NotSaved } from "./NotSaved";
import { ReviewList } from "./ReviewList";
import { ScoreRow } from "./ScoreRow";

/** The items of the rounds lost, as STUDY MISSED studies them. */
const missedItems = (pack: LanguagePack, misses: ReturnType<typeof missesOf>) =>
  missedStudyIds(
    pack,
    misses.map((m) => m.round.itemId),
  );

/**
 * Game over, in the board's place: the score (with NEW BEST for an account
 * that beat its best, or a practice duel's PRACTICE), the pack's game-over phrase, START with STUDY MISSED under it, the
 * level check's `nudge` (an arcade game's), Stik's
 * tip, then every round lost as one list to review, or a game's own
 * (`review`, Avalanche run's mistyped words).
 */
export function GameOverPanel({
  state,
  from,
  pack,
  onStart,
  onRetrySave,
  nudge,
  result,
  resultLine,
  verdict,
  detail,
  review,
}: {
  state: Pick<DuelState, "startedAt" | "rounds" | "score" | "practice"> &
    SavedGame & { minigame: MinigameId };
  /** The game played, as STUDY MISSED names it: a run kept as another minigame's (Road signs) is its own. */
  from: MissedFrom;
  pack: LanguagePack;
  onStart: () => void;
  /** TRY AGAIN, when the game wasn't saved. */
  onRetrySave: () => void;
  nudge: ReactNode;
  /** In the score's place: a game's own result (Ticket office's SCORE · SERVED). */
  result?: string;
  /** Under it: more of the game's result (Dance-off's BEST COMBO · BPM). */
  resultLine?: string;
  /** Beside the score: how the game ended (Avalanche run's CAUGHT). */
  verdict?: string;
  /** Under the score, quieter: the rest of the result (Avalanche run's LASTED · WORDS · BEST). */
  detail?: string;
  /** A game that reviews its own misses, in place of the rounds lost: its list, the items STUDY MISSED studies, and the rounds Stik's tip reads. */
  review?: {
    list: ReactNode;
    itemIds: string[];
    rounds: readonly { itemId: string; right: boolean }[];
  };
}) {
  const t = useTranslations();
  const misses = missesOf(state.rounds);

  const score = result ?? t("finalScore", { score: state.score });
  const itemIds = review?.itemIds ?? missedItems(pack, misses);

  useAnnounce(
    `${t("gameOver")}. ${score}${verdict ? `. ${verdict}` : ""}${state.newBest ? `. ${t("newBest")}` : ""}${isUnsaved(state) ? `. ${t("gameNotSaved")}` : ""}${resultLine ? `. ${resultLine}` : ""}${detail ? `. ${detail}` : ""}`,
  );

  return (
    <ScrollView
      accessibilityLiveRegion="polite"
      contentContainerStyle={styles.panel}
    >
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          {t("gameOver")}
        </Text>
        <ScoreRow
          score={score}
          tag={state.practice ? t("practice.tag") : undefined}
          verdict={verdict}
          newBest={toldBest(state)}
        />
        <NotSaved save={state.save} onRetry={onRetrySave} />
        {resultLine != null && (
          <Text style={styles.resultLine}>{resultLine}</Text>
        )}
        {detail != null && <Text style={styles.detail}>{detail}</Text>}
        <Phrase pack={pack} />
        <GameOverStart missed={{ itemIds, from }} onStart={onStart} />
      </View>
      {nudge}
      {!isUnsaved(state) && (
        <GameOverCoach
          game={{
            minigame: state.minigame,
            startedAt: state.startedAt,
            rounds: review?.rounds ?? coachRounds(state),
            newBest: toldBest(state),
          }}
          pack={pack}
        />
      )}
      {review
        ? review.list
        : misses.length > 0 && <ReviewList misses={misses} />}
    </ScrollView>
  );
}

/** The pack's game-over phrase, if it has one. */
function Phrase({ pack }: { pack: LanguagePack }) {
  const phrase = pack.feedback.gameOver;

  return (
    phrase != null && (
      <LangText t={langText(pack.meta.target, phrase)} style={styles.phrase} />
    )
  );
}

const styles = StyleSheet.create({
  panel: { gap: 22, paddingHorizontal: 20, paddingTop: 26, paddingBottom: 20 },
  // Centred, as the web's game over is on a phone; the review list under it stays left-aligned.
  header: { alignItems: "center", gap: 6 },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 40,
    letterSpacing: 3,
    color: colors.ink,
    textAlign: "center",
  },
  // The score's look (`ScoreRow`).
  resultLine: {
    fontFamily: fonts.pixel,
    fontSize: 20,
    color: colors.ink,
    textAlign: "center",
  },
  // The web's `.overWords`.
  detail: {
    fontFamily: fonts.pixel,
    fontSize: 17,
    letterSpacing: 1,
    color: colors.muted,
    textAlign: "center",
  },
  phrase: { fontSize: 18, color: colors.muted, textAlign: "center" },
});
