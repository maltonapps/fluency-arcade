"use client";

import { lineFor } from "@fluency-arcade/core/features/coach/gameOverLine";
import {
  type GameOverTip,
  gameOverTip,
  missedIds,
} from "@fluency-arcade/core/features/coach/gameOverTip";
import type { MinigameId } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { gameOverReadsQuery } from "@/features/coach/gameOverReads";
import type { DailyLoad } from "@/features/daily/useDailyStatus";
import type { Translator } from "@/i18n/translator";

import { BookIcon } from "../../components/icons/BookIcon";
import { Button } from "../../components/ui/Button";
import { useWordbookHref } from "../wordbook/useWordbookHref";
import { CoachBubble } from "./CoachBubble";

import a from "../account/account.module.css";
import c from "./coach.module.css";

/** The game just played, as Stik's tip reads it: a duel or a Typing race run. */
export interface CoachGame {
  /** Which minigame it was: Ticket office keeps no word history, so its tip names no word. */
  minigame: MinigameId;
  /** Tells games apart, so each game's tip plays in: when it started. */
  startedAt: number;
  /** Each round played, in order: the item it asked and whether it was right. */
  rounds: { itemId: string; right: boolean }[];
  /** Null while the save a new best hangs on is on its way: the tip waits for it. */
  newBest: boolean | null;
  /** A daily challenge that asked all of its items: how many it asked. Null for any other game. */
  dailyDone: number | null;
}

/**
 * Stik's coach row at game over (round 33, option A): one tip about the game
 * just played, under the result. A tip about a word opens the Wordbook, a
 * guest's asks to sign in, and a good game's has no button. On a phone or
 * tablet portrait it is the hub's strip (design round 44, option A). Laid
 * out at the tip's own size before the tip shows, so the review list never
 * moves.
 */
export function GameOverCoach({
  game: played,
  pack,
  signedIn,
  daily,
  onOpenSignIn,
}: {
  game: CoachGame;
  pack: LanguagePack;
  /** Null while the session loads. */
  signedIn: boolean | null;
  /** A daily challenge's status, undefined while it loads; null for any other duel, where it doesn't apply. */
  daily: DailyLoad | null | undefined;
  /** Opens the sign-in dialog; absent where guests never play (the daily challenge). */
  onOpenSignIn?: () => void;
}) {
  const t = useTranslations();

  const game = played.startedAt;
  const packId = pack.meta.id;
  const { minigame, rounds, newBest, dailyDone } = played;
  // Usually read while the last answer's band played (usePrefetchGameOverTip).
  const missed = missedIds(rounds);
  const { data } = useQuery(gameOverReadsQuery(packId, missed, game));
  const reads = missed.length === 0 ? { totals: null, notes: {} } : data;
  // A guest's are null (ADR 0008); an account's null only if its session ended meanwhile.
  const totals =
    signedIn === false
      ? null
      : signedIn === null || reads === undefined
        ? undefined
        : (reads.totals ?? {});
  const counted =
    daily?.status?.doneToday && dailyDone != null
      ? { total: dailyDone, streak: daily.status.streak }
      : null;
  // Until the totals and the daily status are in, the tip they will most
  // likely give (an account's, a word missed for the first time, a daily
  // challenge that counted) holds the strip's size.
  const tip = gameOverTip(
    {
      minigame,
      rounds,
      newBest: newBest ?? true,
      daily:
        daily === undefined && dailyDone != null
          ? { total: dailyDone, streak: 1 }
          : counted,
    },
    totals === undefined ? {} : totals,
  );
  const known =
    totals !== undefined &&
    reads !== undefined &&
    daily !== undefined &&
    newBest !== null;
  const note = "itemId" in tip ? (reads?.notes[tip.itemId] ?? null) : null;
  const reserve = lineFor(tip, pack, game, note, t);
  const line = known ? reserve : null;
  const wordbookHref = useWordbookHref(packId);
  // A good game's tip has no button, so its bubble is shorter on desktop.
  const quiet =
    tip.kind === "best" || tip.kind === "daily" || tip.kind === "unkept";

  return (
    <CoachBubble
      line={line}
      reserve={reserve}
      action={actionFor(tip, wordbookHref, t, onOpenSignIn)}
      className={`${c.over} ${c.strip} ${quiet ? c.overQuiet : ""}`}
    />
  );
}

/** The tip's one button: OPEN WORDBOOK for an account, SIGN IN for a guest, none after a good game. */
function actionFor(
  tip: GameOverTip,
  wordbookHref: string,
  t: Translator,
  onOpenSignIn?: () => void,
): ReactNode {
  switch (tip.kind) {
    case "missedAgain":
    case "missed":
    case "general":
      return (
        <Link href={wordbookHref} className={a.wordbookButton}>
          <BookIcon className={a.wordbookIcon} />
          {t("wordbook.gameOverLink")}
        </Link>
      );
    case "guestMissed":
    case "guest":
      return (
        onOpenSignIn && (
          <Button variant="primary" onClick={onOpenSignIn}>
            {t("coach.signIn")}
          </Button>
        )
      );
    case "best":
    case "daily":
    case "unkept":
      return null;
  }
}
