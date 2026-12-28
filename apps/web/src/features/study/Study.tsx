"use client";
import type { StudyDirection } from "@fluency-arcade/core/features/study/studyOptions";
import type { StudySet } from "@fluency-arcade/core/features/study/studySets";
import type { StudyShelf } from "@fluency-arcade/core/features/study/studyShelf";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { useInBrowser } from "@fluency-arcade/web-ui/lib/useInBrowser.ts";

import { useMenuScreen } from "../../components/MenuScreen";
import { FlashcardSession } from "./FlashcardSession";
import { OptionsBoard } from "./OptionsBoard";
import { SessionPanel } from "./SessionPanel";
import type { LinkedSet } from "./studyDealing";
import { StudySkeleton } from "./StudySkeleton";
import { useStudyBoard } from "./useStudyBoard";
import { useStudyDeal } from "./useStudyDeal";

import b from "./board.module.css";
import s from "./study.module.css";

type StudyProps = {
  /** The topics the pack offers (none: no TOPIC row). */
  topics: readonly Topic[];
  shelf: StudyShelf | null;
  /** The deck a link opened study mode on (`/study/session?scene=`, `/study/session?missed=`); null for none. */
  linked: LinkedSet | null;
  /** The deck a link asks DECK to open on; null for DUE when anything is due, else NEW WORDS. */
  opening: StudySet | null;
};

/**
 * Study mode's screen (#1090): the options board and YOUR SESSION under
 * `bar`, or a flashcard session once START deals one; a drill opens its
 * practice duel on the game page instead, on the same words (#786). While a
 * full page load hydrates, the remembered TOPIC and LEVEL still read as
 * their defaults, so an account's skeleton stays until they are known,
 * unless a link asks for the deck: the deck is picked once, as the board
 * opens (#1445).
 */
export function Study({ bar, ...props }: StudyProps & { bar: ReactNode }) {
  const deal = useStudyDeal(props.linked);
  const inBrowser = useInBrowser();
  const deckKnown = inBrowser || props.opening !== null || props.shelf === null;

  return (
    <>
      {!deal.run && bar}
      {deckKnown ? <StudyVisit {...props} deal={deal} /> : <StudySkeleton />}
    </>
  );
}

/**
 * The board, or the session it dealt. It stays mounted through a session, so
 * the board is as it was after it. A session's `id` keys it, so STUDY MORE
 * deals the same choice again fresh.
 */
function StudyVisit({
  topics,
  shelf,
  linked,
  opening,
  deal: { run, failed, dealing, deal, close },
}: StudyProps & { deal: ReturnType<typeof useStudyDeal> }) {
  const t = useTranslations();
  const { pack } = useMenuScreen();
  const board = useStudyBoard({
    packId: pack.meta.id,
    topics,
    shelf,
    linked,
    opening,
  });
  const { choice } = board;

  if (run) {
    return (
      <FlashcardSession
        key={run.id}
        id={run.id}
        run={run}
        tomorrow={dueTomorrow(shelf, run.direction)}
        dealing={dealing}
        onMore={() =>
          deal({
            set: run.set,
            ...(run.topic && { topic: run.topic }),
            direction: run.direction,
            type: "flashcards",
            size: run.size,
          })
        }
        onBack={close}
      />
    );
  }

  const direction = (d: StudyDirection) =>
    d === "both"
      ? t("study.board.both")
      : t("study.board.way", wayCodes(pack.meta, d));

  return (
    <main className={s.body}>
      <div className={b.layout}>
        <OptionsBoard board={board} direction={direction} failed={failed} />
        <SessionPanel
          choice={choice}
          deck={board.deck}
          answerMs={shelf?.answerMs ?? null}
          dealing={dealing}
          onStart={() => deal(choice)}
        />
      </div>
    </main>
  );
}

/** The cards due tomorrow in a session's direction (both of them under BOTH), for its session end. */
function dueTomorrow(shelf: StudyShelf | null, direction: StudyDirection) {
  if (!shelf) {
    return 0;
  }

  const { toTarget, toBase } = shelf.due;

  return direction === "both"
    ? toTarget.tomorrow + toBase.tomorrow
    : shelf.due[direction].tomorrow;
}

/** A single direction's language codes, as DIRECTION shows it: KO → EN. */
const wayCodes = (
  meta: PackShell["meta"],
  direction: "toTarget" | "toBase",
) => {
  const [from, to] =
    direction === "toBase"
      ? [meta.target, meta.base]
      : [meta.base, meta.target];

  return { from: from.code.toUpperCase(), to: to.code.toUpperCase() };
};
