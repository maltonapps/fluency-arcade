import { WORDBIES_ID } from "@fluency-arcade/core/config/game";
import { toldBest } from "@fluency-arcade/core/features/duel/gameSave";
import { missedStudyIds } from "@fluency-arcade/core/features/study/studySets";
import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import { missesOf, padScore } from "@fluency-arcade/core/game/duel";
import { langText } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { Stik } from "@/features/coach/Stik";
import { GameOverStart } from "@/features/duel/GameOverStart";
import { isUnsaved, NotSaved } from "@/features/duel/NotSaved";
import { ScoreRow } from "@/features/duel/ScoreRow";
import { LevelNudge } from "@/features/level-check/LevelNudge";
import { ART } from "@/lib/pixelSteps";
import { useAnnounce } from "@/lib/useAnnounce";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { colors, fonts } from "@/theme/theme";

import graveyard from "../../../assets/brand/wordbies/graveyard.png";
import { WordbieSprite } from "./Sprite";
import { GROUND, STIK_LEFT } from "./wordbiesLayout";
import { WordbiesReview } from "./WordbiesReview";

/** The Wordbies at the top of game over, at Stik, who winces. */
const MOB = 3;

/**
 * A Wordbies run's game over (`Wd53AApp`): Stik wincing with Wordbies at
 * the door, then the solo game over with the wave reached, the pack's
 * phrase, START to play again with STUDY MISSED under it, the level check's nudge, GOT THROUGH and
 * KNOCKED OUT.
 */
export function WordbiesGameOver({
  state,
  pack,
  onStart,
  onRetrySave,
}: {
  state: WordbiesState;
  pack: LanguagePack;
  onStart: () => void;
  /** TRY AGAIN, when the run wasn't saved. */
  onRetrySave: () => void;
}) {
  const t = useTranslations();
  const reduceMotion = useReduceMotion();
  const misses = missesOf(state.rounds);
  const phrase = pack.feedback.gameOver;
  const score = t("wordbies.result", {
    score: padScore(state.score),
    wave: state.wave,
  });

  useAnnounce(
    `${t("gameOver")}. ${score}${state.newBest ? `. ${t("newBest")}` : ""}${isUnsaved(state.save) ? `. ${t("gameNotSaved")}` : ""}`,
  );

  return (
    <>
      <View style={styles.strip}>
        <Image source={graveyard} style={styles.graveyard} />
        <Stik pose="miss" style={styles.stik} />
        {Array.from({ length: MOB }, (_, i) => (
          <WordbieSprite
            key={i}
            still={reduceMotion}
            delayMs={i * 200}
            style={[styles.mob, { left: (43 + i * 25) * ART }]}
          />
        ))}
      </View>
      <ScrollView
        accessibilityLiveRegion="polite"
        contentContainerStyle={styles.panel}
      >
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>
            {t("gameOver")}
          </Text>
          <ScoreRow score={score} newBest={toldBest(state)} />
          <NotSaved save={state.save} onRetry={onRetrySave} />
          {phrase != null && (
            <LangText
              t={langText(pack.meta.target, phrase)}
              style={styles.phrase}
            />
          )}
          <GameOverStart
            missed={{
              itemIds: missedStudyIds(
                pack,
                misses.map((m) => m.round.itemId),
              ),
              from: WORDBIES_ID,
            }}
            onStart={onStart}
          />
        </View>
        <LevelNudge
          game="wordbies"
          rounds={state.rounds.length}
          right={state.rounds.length - misses.length}
        />
        {state.rounds.length > 0 && <WordbiesReview state={state} />}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  strip: {
    height: 60 * ART,
    overflow: "hidden",
    backgroundColor: colors.night,
    borderTopWidth: 4,
    borderBottomWidth: 4,
    borderColor: colors.ink,
  },
  graveyard: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 768,
    height: 240,
  },
  stik: { position: "absolute", bottom: GROUND, left: STIK_LEFT },
  mob: { position: "absolute", bottom: GROUND },
  panel: { gap: 22, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 20 },
  header: { alignItems: "center", gap: 6 },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 40,
    letterSpacing: 3,
    color: colors.ink,
    textAlign: "center",
  },
  phrase: { fontSize: 18, color: colors.muted, textAlign: "center" },
});
