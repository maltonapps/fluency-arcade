import { dueOpening } from "@fluency-arcade/core/features/study/studyBoard";
import type { StudyDirection } from "@fluency-arcade/core/features/study/studyOptions";
import type {
  FocusSet,
  StudySet,
} from "@fluency-arcade/core/features/study/studySets";
import type { StudyShelf } from "@fluency-arcade/core/features/study/studyShelf";
import type { LanguagePack, PackShell } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { unanswered } from "@/features/account/readLimit";
import { useScreenSize } from "@/lib/useScreenSize";
import { useWide } from "@/lib/WideScreen";
import { TABLET_WIDTH } from "@/theme/theme";

import { BoardScreen } from "./BoardScreen";
import { FirstCard } from "./FirstCard";
import { FlashcardSession } from "./FlashcardSession";
import { OptionsBoard } from "./OptionsBoard";
import { SessionGo } from "./SessionGo";
import { studyShelfQuery } from "./studyQueries";
import { StudySkeleton } from "./StudySkeleton";
import { type LinkedSet, useStudyBoard } from "./useStudyBoard";
import { useStudyRun } from "./useStudyRun";

/**
 * Study mode (#780, #1094): the options board and YOUR SESSION, or a
 * flashcard session once START deals one (`useStudyRun`); a drill opens
 * its practice round over it. While the shelf is read the board's skeleton
 * stands in its place. The edge swipe is off while a session is shown, so
 * it is left only by BACK, to the board. WEAK SPOTS' deck (`focus`,
 * #1213) is read with the shelf and, with words, is the linked deck DECK
 * opens on; with none, as on the web, the board opens as it would unlinked.
 */
export function Study({
  pack,
  linked,
  focus,
  due,
}: {
  pack: LanguagePack;
  linked: LinkedSet | null;
  /** MIXED UP's or RIGHT BUT SLOW's STUDY (`?deck=mixed`, `?deck=slow`); null for neither. */
  focus: FocusSet | null;
  /** The Wordbook's PRACTISE with something due (`?deck=due`): DECK opens on DUE and TOPIC on ALL. */
  due: boolean;
}) {
  const t = useTranslations();
  const { data, isPending, isError, isPaused } = useQuery(
    studyShelfQuery(pack.meta.id, focus),
  );
  const layout = useLayout();
  const focusDeck = data?.focusDeck;
  const focusLink: LinkedSet | null =
    focus && focusDeck && focusDeck.words > 0
      ? { set: focus, name: t(`study.sets.${focus}`), deck: focusDeck }
      : null;
  const shelf = data?.shelf ?? null;
  const link = focusLink ?? linked;

  return (
    <Screen>
      {isPending && !isPaused ? (
        <StudySkeleton {...layout} />
      ) : (
        <StudyBoard
          pack={pack}
          shelf={shelf}
          shelfFailed={unanswered({ isError, isPaused })}
          linked={link}
          opening={link?.set ?? dueOpening(due, shelf)}
          {...layout}
        />
      )}
    </Screen>
  );
}

/** From these widths a browser's panel is beside the board, as the website's: in any window, and in a landscape one. */
const DESKTOP_WIDTH = 1200;
const BESIDE_WIDTH = 900;

/** The screen's layout: a tablet's (YOUR SESSION a panel) and, in landscape, the panel beside the board. */
function useLayout() {
  const { width, height } = useScreenSize();
  const inBrowser = useWide() !== null;
  const wide = width >= TABLET_WIDTH;

  return {
    wide,
    beside: inBrowser
      ? width >= DESKTOP_WIDTH || (width >= BESIDE_WIDTH && width > height)
      : wide && width > height,
  };
}

/** The board and a session once the shelf is read (null when it couldn't be): the board's choices outlast a session. */
function StudyBoard({
  pack,
  shelf,
  shelfFailed,
  linked,
  opening,
  wide,
  beside,
}: {
  pack: LanguagePack;
  shelf: StudyShelf | null;
  shelfFailed: boolean;
  linked: LinkedSet | null;
  opening: StudySet | null;
  wide: boolean;
  beside: boolean;
}) {
  const t = useTranslations();
  const board = useStudyBoard(pack, shelf, linked, opening);
  const { run, busy, failed, deal, act, close } = useStudyRun(pack, linked);
  const { choice } = board;

  const swipe = <Stack.Screen options={{ gestureEnabled: !run?.open }} />;

  if (run?.open) {
    return (
      <>
        {swipe}
        <FlashcardSession
          pack={pack}
          cards={run.cards}
          session={run.session}
          setName={
            run.deal.set === linked?.set
              ? linked.name.toUpperCase()
              : t(`study.sets.${run.deal.set}`)
          }
          tomorrow={dueTomorrow(shelf, run.deal.direction)}
          busy={busy}
          onAction={act}
          onMore={() =>
            deal({
              set: run.deal.set,
              ...(run.deal.topic && { topic: run.deal.topic }),
              direction: run.deal.direction,
              type: "flashcards",
              size: run.deal.size,
            })
          }
          onBack={close}
        />
      </>
    );
  }

  return (
    <BoardScreen
      beside={beside}
      board={
        <OptionsBoard
          board={board}
          direction={(d) => directionName(t, pack.meta, d)}
          failed={failed || shelfFailed}
        />
      }
      card={
        <FirstCard pack={pack} choice={choice} deck={board.deck} panel={wide} />
      }
      go={
        <SessionGo
          size={choice.size}
          empty={board.deck?.words === 0}
          answerMs={shelf?.answerMs ?? null}
          busy={busy}
          panel={wide}
          onStart={() => deal(choice)}
        />
      }
    >
      {swipe}
    </BoardScreen>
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

/** DIRECTION's value as shown: BOTH, or a single way's language codes (KO → EN). */
function directionName(
  t: ReturnType<typeof useTranslations<never>>,
  meta: PackShell["meta"],
  direction: StudyDirection,
) {
  if (direction === "both") {
    return t("study.board.both");
  }

  const [from, to] =
    direction === "toBase"
      ? [meta.target, meta.base]
      : [meta.base, meta.target];

  return t("study.board.way", {
    from: from.code.toUpperCase(),
    to: to.code.toUpperCase(),
  });
}
