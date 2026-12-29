import { WORDBIES_ID } from "@fluency-arcade/core/config/game";
import { missedStudyIds } from "@fluency-arcade/core/features/study/studySets";
import type { WordbiesState } from "@fluency-arcade/core/features/wordbies/wordbies";
import { missesOf, padScore } from "@fluency-arcade/core/game/duel";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { Stik } from "@/features/coach/Stik";
import { GameOverPanel } from "@/features/duel/GameOverPanel";
import { LevelNudge } from "@/features/level-check/LevelNudge";
import { ART } from "@/lib/pixelSteps";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useScreenSize } from "@/lib/useScreenSize";
import { useWide } from "@/lib/WideScreen";
import { colors } from "@/theme/theme";

import { Graveyard } from "./Graveyard";
import { WordbieSprite } from "./Sprite";
import { PHONE_LOOK, wideStrip } from "./wordbiesLayout";
import { WordbiesReview } from "./WordbiesReview";

/** The Wordbies at the top of game over, at Stik, who winces. */
const MOB = 3;

/** Where they stand, in art pixels: the first one's left edge, and each one's from the last. */
const MOB_AT = {
  phone: { first: 43, apart: 25 },
  wide: { first: 60, apart: 29 },
} as const;

/** Stik wincing with Wordbies at the door, over GAME OVER. */
function Strip() {
  const wide = useWide();
  const reduceMotion = useReduceMotion();
  const size = useScreenSize();
  const { first, apart } = MOB_AT[wide ? "wide" : "phone"];
  const strip = wide
    ? wide.strip && wideStrip(size.width)
    : { height: 60 * ART, stikLeft: PHONE_LOOK.stikLeft };

  return (
    strip && (
      <View style={[styles.strip, { height: strip.height }]}>
        <Graveyard width={size.width} />
        <Stik pose="miss" style={[styles.stik, { left: strip.stikLeft }]} />
        {Array.from({ length: MOB }, (_, i) => (
          <WordbieSprite
            key={i}
            still={reduceMotion}
            delayMs={i * 200}
            style={[styles.mob, { left: (first + i * apart) * ART }]}
          />
        ))}
      </View>
    )
  );
}

/**
 * A Wordbies run's game over (`Wd53AApp`): Stik wincing with Wordbies at
 * the door, then the shared game over with the wave reached, the pack's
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
  const { rounds } = state;
  const misses = missesOf(rounds);

  return (
    <>
      <Strip />
      <GameOverPanel
        state={{ ...state, minigame: null, practice: false }}
        from={WORDBIES_ID}
        pack={pack}
        onStart={onStart}
        onRetrySave={onRetrySave}
        phoneTop={20}
        result={t("wordbies.result", {
          score: padScore(state.score),
          wave: state.wave,
        })}
        nudge={
          <LevelNudge
            game="wordbies"
            rounds={rounds.length}
            right={rounds.length - misses.length}
          />
        }
        review={{
          list: rounds.length > 0 && <WordbiesReview state={state} />,
          itemIds: missedStudyIds(
            pack,
            misses.map((m) => m.round.itemId),
          ),
          rounds: [],
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  strip: {
    overflow: "hidden",
    backgroundColor: colors.night,
    borderTopWidth: 4,
    borderBottomWidth: 4,
    borderColor: colors.ink,
  },
  stik: { position: "absolute", bottom: PHONE_LOOK.ground },
  mob: { position: "absolute", bottom: PHONE_LOOK.ground },
});
