import {
  fitsBeside,
  tipChars,
} from "@fluency-arcade/core/features/coach/coachPhase";
import { lineFor } from "@fluency-arcade/core/features/coach/gameOverLine";
import {
  type GameOverGame,
  gameOverTip,
  missedIds,
  opensWordbook,
} from "@fluency-arcade/core/features/coach/gameOverTip";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import { useTranslations } from "use-intl";

import { gameOverReadsQuery } from "@/features/duel/accountSaves";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useTablet } from "@/lib/useTablet";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

import { CoachBubble } from "./CoachBubble";
import { CoachDots } from "./CoachDots";
import { OpenWordbook } from "./OpenWordbook";
import { Stik } from "./Stik";
import { TypedTip } from "./TypedTip";
import { useCoachPhase } from "./useCoachPhase";

interface CoachProps {
  /** The game just played (a duel or a Typing race run): when it started, each round's item and whether it was right, and whether it beat the best. */
  game: Omit<GameOverGame, "daily" | "newBest"> & {
    startedAt: number;
    /** Null while the save a new best hangs on is on its way: the tip waits for it. */
    newBest: boolean | null;
  };
  pack: LanguagePack;
}

/** The game's tip and its line, and whether what it hangs on is `known` yet. */
function useTip({ game, pack }: CoachProps) {
  const t = useTranslations();
  const { minigame, startedAt, rounds, newBest } = game;
  const missed = missedIds(rounds);
  const { data } = useQuery(
    gameOverReadsQuery(pack.meta.id, missed, startedAt),
  );
  const known = newBest !== null && (missed.length === 0 || data !== undefined);
  // Until the misses are in, the tip they will most likely give (a word missed for the first time) holds the row's size.
  const totals = data?.totals ?? {};
  const tip = gameOverTip(
    { minigame, rounds, newBest: newBest ?? true, daily: null },
    totals,
  );
  const note = "itemId" in tip ? (data?.notes[tip.itemId] ?? null) : null;
  const line = lineFor(tip, pack, startedAt, note, t);

  return { tip, line, known };
}

/**
 * Stik's coach row at game over, one framed panel as on the web: one tip about the game just played, under
 * the result, as on the web. An account's tip names a word it missed (again)
 * or cheers a new best; one about a miss, and the general one, has OPEN
 * WORDBOOK, beside a short tip and under a long one on a phone. Laid out at the tip's own
 * size, button included, before the account's misses arrive, so the review list never moves.
 * It arrives as on the web: typing dots while Stik waits, then the tip types
 * in and Stik takes its pose; a tap shows the whole tip at once. On a
 * desktop the tip is a speech bubble beside him (`CoachBubble`), but still
 * the panel in a window held upright, as on the website.
 */
export function GameOverCoach({ game, pack }: CoachProps) {
  const reduceMotion = useReduceMotion();
  const tablet = useTablet();
  const wide = useWide();
  const { tip, line, known } = useTip({ game, pack });
  const key = known ? JSON.stringify(line.tip) : null;
  const chars = tipChars(line.text);
  const { phase, skip } = useCoachPhase(key, chars);
  const under = !tablet && !fitsBeside(line.text);
  const talking = phase === "typing" || phase === "done";

  const pose = talking ? line.pose : "wait";
  const text = (
    <TypedTip
      key={key}
      text={line.text}
      phase={phase}
      style={wide !== null && styles.wideTip}
    />
  );

  if (wide && !wide.upright) {
    return (
      <CoachBubble
        wide={wide}
        phase={phase}
        quiet={!opensWordbook(tip)}
        hidden={!known}
        stik={<Stik pose={pose} style={[wholePixels(wide.s), styles.feet]} />}
        tip={text}
        button={
          opensWordbook(tip) && (
            <OpenWordbook
              phase={phase}
              chars={chars}
              style={styles.bubbleButton}
            />
          )
        }
        onSkip={skip}
      />
    );
  }

  return (
    <View style={[styles.row, wide && styles.wideRow]}>
      <Stik pose={pose} style={[styles.stik, wide && wholePixels(wide.s)]} />
      <Pressable
        // A touch shortcut only: screen readers get the whole tip from the start.
        accessible={false}
        focusable={false}
        // The tip that holds the row's size isn't read out before the real one is in.
        aria-hidden={!known}
        onPress={skip}
        style={[styles.bubble, under ? styles.stacked : styles.beside]}
      >
        <View style={!under && styles.text}>{text}</View>
        {opensWordbook(tip) && (
          <OpenWordbook
            phase={phase}
            chars={chars}
            style={under ? styles.buttonUnder : styles.buttonBeside}
          />
        )}
        {(phase === "dots" || phase === "hold") && (
          <CoachDots still={reduceMotion} />
        )}
      </Pressable>
    </View>
  );
}

/** Stik at whole screen pixels to an art pixel, as on the website, whatever the step he is drawn at. */
const wholePixels = (s: number) =>
  ({ zoom: Math.floor(2 * s) / (2 * s) }) as ViewStyle;

const styles = StyleSheet.create({
  // One framed panel, as the web's coach strip: a lilac edge with its offset shadow.
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginRight: 6,
    marginBottom: 6,
    padding: 10,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.line,
    boxShadow: pixelShadow(6, colors.line),
  },
  wideRow: {
    gap: 16,
    marginRight: 7,
    marginBottom: 7,
    paddingVertical: 0,
    paddingLeft: 12,
    paddingRight: 17,
    boxShadow: pixelShadow(7, colors.line),
  },
  wideTip: { marginVertical: 14, fontSize: 20, lineHeight: 26 },
  // The sheet's feet sit 2 art pixels above its bottom.
  feet: { marginBottom: -4 },
  bubbleButton: { flexShrink: 0, alignSelf: "center" },
  // On the panel's floor, as the web's.
  stik: { alignSelf: "flex-end" },
  bubble: { flex: 1, gap: 12 },
  stacked: { justifyContent: "center" },
  // A button too wide to leave the text 7 letters' width goes under it.
  beside: { flexDirection: "row", flexWrap: "wrap", alignItems: "center" },
  text: { flexGrow: 1, flexShrink: 1, flexBasis: 7 * 16 },
  buttonUnder: { alignSelf: "flex-end", maxWidth: "100%" },
  buttonBeside: { marginStart: "auto", maxWidth: "100%" },
});
