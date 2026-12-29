import type { SaveAction } from "@fluency-arcade/core/features/duel/gameSave";
import {
  startSession,
  type StudyAction,
  type StudyCard,
  studyReducer,
  type StudySession,
} from "@fluency-arcade/core/features/study/flashcards";
import type { StudyChoice } from "@fluency-arcade/core/features/study/studyBoard";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { BackHandler } from "react-native";

import { readerOf } from "@/features/account/accountReads";
import { useSaveGame } from "@/features/duel/useSaveGame";
import { useSettings } from "@/features/settings/SettingsProvider";
import { useInFlight } from "@/lib/useInFlight";

import { drillRoute } from "./studyDrill";
import { type Deal, dealStudy, saveStudy } from "./studyQueries";
import type { LinkedSet } from "./useStudyBoard";

/** A session dealt: what it was dealt from, its cards, its state, and whether it is on screen (false once BACK left it for the options board). */
export type StudyRun = {
  deal: Deal;
  cards: StudyCard[];
  session: StudySession;
  open: boolean;
};

/**
 * Study mode's sessions in one pack (#780, #1094): START deals the options
 * board's choice (`deal`; the linked deck's with its `linked` scene or
 * items). A drill (#883) plays its practice round on the dealt words,
 * pushed over the board so BACK returns to it; Flashcards, or a drill with
 * too few words, deals a flashcard session, each card in its own direction
 * under BOTH, whose cards are flipped and rated (`act`), and BACK leaves it
 * for the board (`close`), Android's back included. A session is sent
 * once, as one duel, when it ends or is left (`useSaveGame`); `busy` holds
 * START back until it is in, so a card just rated isn't dealt again, and a
 * second tap while a deal is in flight is refused at once. `failed` when
 * the last deal couldn't be read.
 */
export function useStudyRun(pack: LanguagePack, linked: LinkedSet | null) {
  const packId = pack.meta.id;
  const router = useRouter();
  const { difficulty } = useSettings();
  const [run, setRun] = useState<StudyRun | null>(null);
  const inFlight = useInFlight<true>();
  const dealing = useMutation({
    mutationFn: (deal: Deal) => dealStudy(packId, deal),
    // With no connection it fails at once and the board says so, not paused until there is one.
    networkMode: "always",
  });

  /**
   * A deal that came back: a drill's practice round pushed over the board,
   * else the flashcard session. Nothing left to deal (all studied
   * meanwhile): the board stays.
   */
  const dealt = (cards: StudyCard[], deal: Deal) => {
    const drill =
      deal.direction !== "both" &&
      drillRoute(
        deal.exercise,
        pack,
        cards.map((c) => c.itemId),
        deal.direction,
      );

    if (drill) {
      router.push(drill);

      return;
    }

    // Only cards with a face: an item the pack no longer has as a word or
    // phrase (a retired id, a pack update since the deal) is left out.
    const faced = cards.filter((c) => {
      const kind = findItem(pack, c.itemId)?.kind;

      return kind === "word" || kind === "phrase";
    });

    setRun(
      faced.length > 0
        ? {
            deal,
            cards: faced,
            session: startSession(
              faced.map((c) => c.itemId),
              Date.now(),
            ),
            open: true,
          }
        : null,
    );
  };

  const played = (run?.session.ratings.length ?? 0) > 0;
  const over = run != null && (run.session.queue.length === 0 || !run.open);
  // How the save of the last session ended.
  const [saved, setSaved] = useState<SaveAction | null>(null);

  useSaveGame(
    { startedAt: run?.session.startedAt ?? 0, played, over },
    (queryClient) => {
      // Read as the session ends: TRY AGAIN sends it as the same account.
      const player = readerOf(queryClient);

      return {
        startedAt: run?.session.startedAt ?? 0,
        best: null,
        send: () =>
          run
            ? saveStudy(
                queryClient,
                run.deal.direction === "both"
                  ? {
                      packId,
                      direction: null,
                      directions: new Map(
                        run.cards.map((c) => [c.itemId, c.direction]),
                      ),
                    }
                  : { packId, direction: run.deal.direction },
                run.session,
                Date.now(),
                player,
              )
            : Promise.resolve(false),
      };
    },
    setSaved,
  );
  const open = run?.open ?? false;
  const close = () => setRun((r) => r && { ...r, open: false });

  useEffect(() => {
    if (!open) {
      return;
    }

    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setRun((r) => r && { ...r, open: false });

      return true;
    });

    return () => sub.remove();
  }, [open]);

  return {
    run,
    busy:
      dealing.isPending ||
      (played && over && saved?.game !== run.session.startedAt),
    failed: dealing.isError,
    deal: ({ set, topic, direction, type, size }: StudyChoice) => {
      if (!inFlight.start(true)) {
        return;
      }

      const deal: Deal = {
        set,
        ...(topic && { topic }),
        direction,
        difficulty,
        exercise: type,
        size,
        ...(linked?.set === "scene" &&
          set === "scene" && { sceneId: linked.id }),
        ...(linked?.set === "missed" &&
          set === "missed" && { missedIds: linked.itemIds }),
      };

      // The call's own callbacks: TanStack drops them once the board is
      // left, so a slow deal never pushes a drill over another screen.
      dealing.mutate(deal, {
        onSuccess: (cards) => dealt(cards, deal),
        onSettled: inFlight.stop,
      });
    },
    act: (action: StudyAction) => {
      setRun((r) => r && { ...r, session: studyReducer(r.session, action) });
    },
    close,
  };
}
