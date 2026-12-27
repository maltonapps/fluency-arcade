"use client";

import { sizeMin } from "@fluency-arcade/core/features/study/studyOptions";
import { modeName } from "@fluency-arcade/core/game/modeName";
import { useFormatter, useTranslations } from "next-intl";

import { useMenuScreen } from "../../components/MenuScreen";
import { MenuRow } from "./BoardRows";
import { SizeRow } from "./SizeRow";
import type { useStudyBoard } from "./useStudyBoard";

import b from "./board.module.css";

/**
 * The options board (#1415, round 79 option A): a line each for DECK, TOPIC
 * (none in a pack with no topics), DIRECTION, SIZE and TYPE, then LEVEL
 * while DECK is NEW WORDS. All but SIZE open a list. A guest sees the rows
 * greyed, DECK with its count when the deck is known (a link's).
 */
export function OptionsBoard({
  board,
  direction,
  failed,
}: {
  board: ReturnType<typeof useStudyBoard>;
  /** A DIRECTION as shown: KO → EN, or BOTH. */
  direction: (d: typeof board.choice.direction) => string;
  /** The last deal didn't load (offline, signed out elsewhere). */
  failed: boolean;
}) {
  const t = useTranslations();
  const format = useFormatter();
  const { account } = useMenuScreen();
  const { choice, choices, count } = board;
  const off = account.user == null;

  return (
    <section className={b.board} aria-label={t("study.board.title")}>
      {failed && (
        <p className={b.failed} role="alert">
          {t("study.loadFailed")}
        </p>
      )}
      <MenuRow
        label={t("study.board.deck")}
        value={choice.set}
        choices={choices.deck}
        name={(set) => t(`study.sets.${set}`)}
        count={count === null ? undefined : format.number(count)}
        missed={choice.set === "missed"}
        off={off}
        onPick={board.pickSet}
      />
      {choices.topic.length > 0 && (
        <MenuRow
          label={t("study.board.topic")}
          value={board.topic}
          choices={choices.topic}
          name={(v) => (v === "all" ? t("topics.all") : t(`topics.names.${v}`))}
          off={off}
          onPick={board.pickTopic}
        />
      )}
      <MenuRow
        label={t("study.board.direction")}
        value={choice.direction}
        choices={choices.direction}
        name={direction}
        off={off}
        onPick={board.pickDirection}
      />
      <SizeRow
        size={choice.size}
        min={sizeMin(choice.type, count ?? 0)}
        count={count}
        locked={off}
        onSize={board.setSize}
      />
      <MenuRow
        label={t("study.board.type")}
        value={choice.type}
        choices={choices.type}
        name={(e) => modeName(t, e).toUpperCase()}
        off={off}
        onPick={board.pickType}
      />
      {choices.level.length > 0 && (
        <MenuRow
          label={t("study.board.level")}
          value={board.difficulty}
          choices={choices.level}
          name={(d) => t(`difficulty.names.${d}`)}
          off={off}
          onPick={board.setDifficulty}
        />
      )}
    </section>
  );
}
