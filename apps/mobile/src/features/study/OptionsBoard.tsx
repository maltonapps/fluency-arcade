import { sizeMin } from "@fluency-arcade/core/features/study/studyOptions";
import { modeName } from "@fluency-arcade/core/game/modeName";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useFormatter, useTranslations } from "use-intl";

import { useTablet } from "@/lib/useTablet";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { BOARD_SIZES } from "./boardArt";
import { MenuRow } from "./BoardRows";
import { SizeRow } from "./SizeRow";
import type { Board } from "./useStudyBoard";

/** The board's padding above and below its rows on a desktop. */
const WIDE_PADDING = 8;

/**
 * The options board (#1415, round 79 option A, as the web's): a line each
 * for DECK, TOPIC (none in a pack with no topics), DIRECTION, SIZE and TYPE,
 * then LEVEL while DECK is NEW WORDS. All but SIZE open a list. The app has
 * no guests (ADR 0008), so no row is ever locked.
 */
export function OptionsBoard({
  board,
  direction,
  failed,
}: {
  board: Board;
  /** A DIRECTION as shown: KO → EN, or BOTH. */
  direction: (d: Board["choice"]["direction"]) => string;
  /** The shelf or the last deal didn't load (offline, signed out elsewhere). */
  failed: boolean;
}) {
  const t = useTranslations();
  const format = useFormatter();
  const { choice, choices, count } = board;

  return (
    <BoardFrame label={t("study.board.title")}>
      {failed && (
        <Text accessibilityRole="alert" style={styles.failed}>
          {t("study.loadFailed")}
        </Text>
      )}
      <MenuRow
        label={t("study.board.deck")}
        value={choice.set}
        choices={choices.deck}
        name={(set) => t(`study.sets.${set}`)}
        count={count === null ? undefined : format.number(count)}
        missed={choice.set === "missed"}
        onPick={board.pickSet}
      />
      {choices.topic.length > 0 && (
        <MenuRow
          label={t("study.board.topic")}
          value={board.topic}
          choices={choices.topic}
          name={(v) => (v === "all" ? t("topics.all") : t(`topics.names.${v}`))}
          onPick={board.pickTopic}
        />
      )}
      <MenuRow
        label={t("study.board.direction")}
        value={choice.direction}
        choices={choices.direction}
        name={direction}
        onPick={board.pickDirection}
      />
      <SizeRow
        size={choice.size}
        min={sizeMin(choice.type, count ?? 0)}
        count={count}
        onSize={board.setSize}
      />
      <MenuRow
        label={t("study.board.type")}
        value={choice.type}
        choices={choices.type}
        name={(e) => modeName(t, e).toUpperCase()}
        onPick={board.pickType}
      />
      {choices.level.length > 0 && (
        <MenuRow
          label={t("study.board.level")}
          value={board.difficulty}
          choices={choices.level}
          name={(d) => t(`difficulty.names.${d}`)}
          onPick={board.setDifficulty}
        />
      )}
    </BoardFrame>
  );
}

/** The board's white panel with its teal edge, the rows inside; on a tablet with room for all six, so nothing moves when LEVEL comes and goes. Shared with the skeleton. */
export function BoardFrame({
  label,
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  const tablet = useTablet();

  if (useWide()) {
    return (
      <View
        {...(label !== undefined && { role: "region", "aria-label": label })}
        style={[styles.board, styles.boardTablet, styles.wideBoard]}
      >
        {/* Not cut, for a row's focus corners: `web.css` takes the last row's line off. */}
        <View {...{ dataSet: { boardRows: true } }}>{children}</View>
      </View>
    );
  }

  return (
    <View
      accessibilityLabel={label}
      style={[styles.board, tablet && styles.boardTablet]}
    >
      {/* Cuts off the last row's line. */}
      <View style={styles.clip}>
        <View style={styles.rows}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    paddingVertical: BOARD_SIZES.padding,
    paddingHorizontal: 10,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8, colors.player),
  },
  boardTablet: {
    minHeight: 6 * BOARD_SIZES.row + 2 * (BOARD_SIZES.padding + BORDER),
    paddingHorizontal: 20,
  },
  wideBoard: {
    flexGrow: 1,
    minHeight: 6 * BOARD_SIZES.row + 2 * (WIDE_PADDING + BORDER),
    paddingVertical: WIDE_PADDING,
  },
  clip: { overflow: "hidden" },
  rows: { marginBottom: -2 },
  failed: {
    paddingVertical: 8,
    fontFamily: fonts.words,
    fontSize: 15,
    color: colors.rivalInk,
  },
});
