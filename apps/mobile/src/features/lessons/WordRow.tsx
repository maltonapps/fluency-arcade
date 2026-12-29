import { lessonMeanings } from "@fluency-arcade/core/features/lessons/topicLessons";
import { langText, targetText } from "@fluency-arcade/core/game/types";
import type { PackShell, WordItem } from "@fluency-arcade/core/packs/types";
import { StyleSheet, View } from "react-native";

import { LangText } from "@/components/LangText";
import { SCREEN_SIDES } from "@/features/script/lessonStyles";
import { SayButton } from "@/features/sound/SayButton";
import { VoicePlace } from "@/features/sound/VoicePlace";
import { VOICES_COME_LATE } from "@/game/minigames/listening/useDeviceVoices";
import { pickFont } from "@/lib/pickFont";
import { useScreenSize } from "@/lib/useScreenSize";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors } from "@/theme/theme";

import { ROW_HEIGHT, SHADOW, WIDE_ROW, wideColumn } from "./lessonLayout";

/** A row's padding at the sides, and its speaker with the gap before it. */
const ROW_PAD = 12;
const SPEAKER = 44 + 10;
/** A word's type sizes: smaller only where a long one would break inside. */
const WORD = { most: 21, least: 14, height: 3 * 21 * 1.2 } as const;

/** The same on a desktop. */
const WIDE_SPEAKER = 44 + 14;
const WIDE_WORD = { most: 26, least: 14, height: 3 * 26 * 1.2 } as const;

/** One word's row: the word (its reading under it), its meanings, its note where it has one, and its speaker at the end. The row being said is lit. */
export function WordRow({
  pack,
  word,
  note,
  saying,
  canSay,
  onSay,
  last,
}: {
  pack: PackShell;
  word: WordItem;
  note: string | undefined;
  saying: boolean;
  /** Whether a voice on the device speaks the language. */
  canSay: boolean;
  onSay: () => void;
  /** The panel's last row: no rule under it. */
  last: boolean;
}) {
  const { width, fontScale } = useScreenSize();
  const wide = useWide();
  const { target, base } = pack.meta;
  // Its room is kept where a voice may still come.
  const speaker = canSay || VOICES_COME_LATE;
  const fontSize = pickFont([word.target], {
    ...(wide ? WIDE_WORD : WORD),
    width: wide
      ? wideColumn(wide).width -
        2 * (BORDER + WIDE_ROW.padding) -
        (speaker ? WIDE_SPEAKER : 0)
      : width -
        SCREEN_SIDES -
        SHADOW -
        2 * (BORDER + ROW_PAD) -
        (speaker ? SPEAKER : 0),
    fontScale,
  });

  return (
    <View
      style={[
        styles.row,
        wide && styles.wideRow,
        saying && styles.rowSaying,
        last && styles.last,
      ]}
    >
      <View style={styles.words}>
        <LangText
          t={targetText(target, word)}
          style={[styles.word, wide && styles.wideWord, { fontSize }]}
        />
        <LangText
          t={langText(base, lessonMeanings(word).join(", "))}
          style={[styles.meaning, wide && styles.wideMeaning]}
        />
        {note != null && (
          <LangText
            t={langText(base, note)}
            style={[styles.note, wide && styles.wideNote]}
          />
        )}
      </View>
      <VoicePlace canSay={canSay}>
        <SayButton text={word.target} saying={saying} onSay={onSay} />
      </VoicePlace>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: ROW_HEIGHT,
    paddingHorizontal: ROW_PAD,
    paddingVertical: 6,
    borderBottomWidth: 3,
    borderColor: colors.track,
  },
  wideRow: {
    gap: 14,
    minHeight: WIDE_ROW.height,
    paddingHorizontal: WIDE_ROW.padding,
    paddingVertical: 4,
  },
  last: { borderBottomWidth: 0 },
  rowSaying: { backgroundColor: colors.accentPale },
  words: { flex: 1, gap: 2, minWidth: 0 },
  word: { lineHeight: 26, color: colors.ink },
  meaning: { fontSize: 15, lineHeight: 19, color: colors.muted },
  wideWord: { lineHeight: 30 },
  wideMeaning: { lineHeight: 18 },
  // Marked off in the study area's teal.
  note: {
    marginTop: 2,
    paddingLeft: 8,
    fontSize: 13,
    lineHeight: 17,
    color: colors.ink,
    borderLeftWidth: 3,
    borderColor: colors.player,
  },
  wideNote: { fontSize: 12, lineHeight: 15 },
});
