import type { StudyChoice } from "@fluency-arcade/core/features/study/studyBoard";
import {
  type DeckCounts,
  exerciseFirst,
} from "@fluency-arcade/core/features/study/studyExercises";
import { langText, targetText } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { type ReactNode, useState } from "react";
import { StyleSheet, View } from "react-native";

import { LangText } from "@/components/LangText";
import { BORDER, colors, pixelShadow } from "@/theme/theme";

/** The least height the card is drawn in: a long phrase over its meaning, on a narrow phone. */
const LEAST_ROOM = 150;

/**
 * The first card's front, in its direction: the target word under target
 * → base, its meaning under base → target. Under BOTH the first card's way
 * is only dealt at START, so it shows both sides, the word over its
 * meaning. None for a deck with nothing to deal.
 */
export function FirstCard({
  pack,
  choice,
  deck,
  panel,
}: {
  pack: LanguagePack;
  choice: StudyChoice;
  /** Null while unknown (the shelf didn't load). */
  deck: DeckCounts | null;
  panel: boolean;
}) {
  const id = deck ? exerciseFirst(choice.type, deck) : undefined;
  const item = id === undefined ? undefined : findItem(pack, id);
  const { target, base } = pack.meta;
  const { direction } = choice;
  const shown = item?.kind === "word" || item?.kind === "phrase";
  const [meaning = ""] = shown ? item.base : [];
  const front = shown && direction !== "toTarget" ? item.target : meaning;

  return (
    <CardRoom panel={panel}>
      {shown && (
        <>
          {direction !== "toTarget" && (
            <LangText
              t={targetText(target, item)}
              style={[styles.front, { fontSize: frontSize(front) }]}
            />
          )}
          {direction !== "toBase" && (
            <LangText
              t={langText(base, meaning)}
              style={
                direction === "both"
                  ? styles.meaning
                  : [styles.front, { fontSize: frontSize(front) }]
              }
            />
          )}
        </>
      )}
    </CardRoom>
  );
}

/**
 * The card around `children`, filling the room it is given: none without
 * them, nor on a phone (not `panel`) where the room is too small (320×568).
 * Shared with the skeleton.
 */
export function CardRoom({
  panel,
  children,
}: {
  panel: boolean;
  children: ReactNode;
}) {
  const [room, setRoom] = useState(0);

  return (
    <View
      style={[styles.room, panel && styles.roomPanel]}
      onLayout={(e) => setRoom(e.nativeEvent.layout.height)}
    >
      {children && (panel || room >= LEAST_ROOM) && (
        <View style={styles.card}>{children}</View>
      )}
    </View>
  );
}

/** The front's text size, smaller for a long one, so no word breaks and a phrase takes two or three lines. */
const frontSize = ({ length }: string) =>
  length <= 8 ? 40 : length <= 14 ? 30 : 22;

const styles = StyleSheet.create({
  room: { flex: 1 },
  roomPanel: { minHeight: 200 },
  card: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    padding: 10,
    // Room for the shadow.
    marginBottom: 6,
    backgroundColor: colors.white,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(6, colors.line),
  },
  front: { color: colors.ink, textAlign: "center" },
  meaning: { fontSize: 16, color: colors.ink, textAlign: "center" },
});
