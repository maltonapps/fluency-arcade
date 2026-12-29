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
import { useWide } from "@/lib/WideScreen";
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
  const wide = useWide() !== null;
  const front = shown && direction !== "toTarget" ? item.target : meaning;
  const size = wide ? wideFrontSize(front) : frontSize(front);

  return (
    <CardRoom panel={panel}>
      {shown && (
        <>
          {direction !== "toTarget" && (
            <LangText
              t={targetText(target, item)}
              style={[styles.front, { fontSize: size }]}
            />
          )}
          {direction !== "toBase" && (
            <LangText
              t={langText(base, meaning)}
              style={
                direction === "both"
                  ? [styles.meaning, wide && { fontSize: wideMeaning(size) }]
                  : [styles.front, { fontSize: size }]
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
  const wide = useWide() !== null;

  return (
    <View
      style={[styles.room, panel && styles.roomPanel]}
      onLayout={(e) => setRoom(e.nativeEvent.layout.height)}
    >
      {children && (panel || room >= LEAST_ROOM) && (
        <View style={[styles.card, wide && styles.wideCard]}>{children}</View>
      )}
    </View>
  );
}

/** The front's text size, smaller for a long one, so no word breaks and a phrase takes two or three lines. */
const frontSize = ({ length }: string) =>
  length <= 8 ? 40 : length <= 14 ? 30 : 22;

/** A desktop front longer than this is set smaller: it takes several lines. */
const LONG_FRONT = 20;

/** The website's size for a front in the panel's 300 wide card, held to its longest word, so none breaks. */
const wideFrontSize = (text: string) =>
  Math.min(
    text.length > LONG_FRONT ? 27 : 46,
    420 / Math.max(1, ...text.split(" ").map((word) => word.length)),
  );

/** The meaning under a front of `size`, under BOTH. */
const wideMeaning = (size: number) => Math.max(14, Math.min(20, 0.6 * size));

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
  wideCard: { padding: 8, marginRight: 6 },
  front: { color: colors.ink, textAlign: "center" },
  meaning: { fontSize: 16, color: colors.ink, textAlign: "center" },
});
