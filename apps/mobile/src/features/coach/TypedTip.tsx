import type { CoachPart } from "@fluency-arcade/core/features/coach/coachParts";
import {
  charMs,
  type CoachPhase,
  tipChars,
  typedChars,
  typedSplit,
} from "@fluency-arcade/core/features/coach/coachPhase";
import { Fragment, useEffect, useState } from "react";
import { StyleSheet, Text, type TextStyle } from "react-native";

import { LangText } from "@/components/LangText";
import { colors, fonts } from "@/theme/theme";

/**
 * The coach's tip, laid out in full from the start so nothing moves, its
 * characters showing one by one while `phase` is `typing` (the web's
 * `coachType`) and all of them once it is `done`. Key it by the tip, so a
 * new one types from the start.
 */
export function TypedTip({
  text,
  phase,
  style,
}: {
  text: readonly CoachPart[];
  phase: CoachPhase;
  style?: TextStyle | false;
}) {
  const chars = tipChars(text);
  const [elapsed, setElapsed] = useState(0);

  // Animated can't fade a character inside one Text (the characters are
  // spans of one native view, with no opacity of their own), so the typing
  // steps on a timer instead, at the web's rate.
  useEffect(() => {
    if (phase !== "typing") {
      return;
    }

    const start = Date.now();
    const id = setInterval(() => {
      setElapsed(Date.now() - start);
    }, charMs(chars));

    return () => {
      clearInterval(id);
    };
  }, [phase, chars]);

  const typed =
    phase === "done"
      ? chars
      : phase === "typing"
        ? typedChars(elapsed, chars)
        : 0;
  const pieces = typedSplit(text, typed);

  return (
    <Text style={[styles.text, style]}>
      {/* Index keys: the tip's pieces are fixed while shown. */}
      {text.map((part, i) => {
        if (typeof part === "string") {
          const [seen, unseen] = pieces[i];

          return (
            <Fragment key={i}>
              {seen}
              <Text style={styles.unseen}>{unseen}</Text>
            </Fragment>
          );
        }

        const [seen, unseen] = pieces[i];
        const ink = part.good ? styles.good : styles.missed;

        return (
          <Fragment key={i}>
            <LangText
              t={{ ...part, text: seen, reading: undefined }}
              style={ink}
            />
            {/* The word's reading shows once the whole word has typed in. */}
            <LangText
              t={{ ...part, text: unseen }}
              style={[ink, unseen !== "" && styles.unseen]}
            />
          </Fragment>
        );
      })}
    </Text>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: fonts.words, fontSize: 16, color: colors.ink },
  missed: { color: colors.wrongInk },
  good: { color: colors.playerInk },
  // In the panel's own colour: Android drops a transparent colour on a
  // nested Text, so the rest would show.
  unseen: { color: colors.board },
});
