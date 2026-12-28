"use client";

import { gameHref } from "@fluency-arcade/core/game/gamePaths";
import type { Direction } from "@fluency-arcade/core/game/types";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, useLayoutEffect, useState } from "react";

import { useSoloSettings } from "@/features/arcade/soloSettings";
import { type CoachTip, guestTip } from "@/features/coach/coachTip";

import {
  Button,
  buttonClass,
} from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";

import { useMenuScreen } from "../../components/MenuScreen";
import { CoachBubble } from "../coach/CoachBubble";
import { useLessonsDone } from "../lessons/useLessonsDone";
import { lineFor, reserveFor } from "./hubCoachLine";

import c from "../coach/coach.module.css";

/**
 * Loaded only once the player taps Practise, so the minigame registry it
 * reaches stays out of the hub's first load. `loading` gives it its own
 * Suspense boundary: without one, loading it would suspend the hub's, whose
 * hiding runs the layout effect below and closes the chooser at once. Its
 * fallback is empty, since the chooser itself shows nothing until its counts
 * load, and it opens as a dialog.
 */
const PracticeChooser = dynamic(
  async () => (await import("../study/PracticeChooser")).PracticeChooser,
  { loading: () => null },
);

/** A tip's button that goes to another screen. */
const link = (href: string, label: string, onClick?: () => void) => (
  <Link
    href={href}
    className={buttonClass(undefined, "primary", "menu")}
    onClick={onClick}
  >
    {label}
  </Link>
);

/** The tip's button into what it suggests; none for a celebration. */
function tipAction(
  tip: CoachTip | undefined,
  t: Translator,
  on: {
    signIn: () => void;
    practise: () => void;
    direction: (d: Direction) => void;
  },
): ReactNode {
  switch (tip?.kind) {
    case "guest":
      return (
        <Button variant="primary" size="menu" onClick={on.signIn}>
          {t("coach.signIn")}
        </Button>
      );
    case "missed":
      return (
        <Button
          variant="primary"
          size="menu"
          aria-haspopup="dialog"
          onClick={on.practise}
        >
          {t("practice.button")}
        </Button>
      );
    case "streak":
      return link("/daily", t("coach.playDaily"));
    case "untried":
      return link(gameHref(tip.minigameId), t("coach.tryIt"));
    // Word Strike with the weaker direction chosen, as the player's own setting.
    case "direction":
      return link(gameHref("word-strike"), t("coach.play"), () => {
        on.direction(tip.weaker);
      });
    // A celebration: nothing to press.
    case "gotDown":
    case undefined:
      return null;
    // "Can you beat it?": that game, at its ready screen.
    case "best":
      return link(gameHref(tip.minigameId), t("coach.play"));
    // Word lessons show a word before a game asks it (#1325, a guest's #1343).
    case "firstWords":
    case "welcome":
      return link("/study/lessons", t("lessons.title"));
    case "slow":
    case "nudge":
      return link("/arcade", t("coach.play"));
  }
}

/**
 * The hub's coach strip (round 33, option A), between the top bar and the
 * cards: one tip from the player's stats and the button into what it
 * suggests. On a phone or tablet it is one strip with Stik inside (round 40,
 * option A).
 */
export function HubCoach({
  tip,
}: {
  /** Read with the page, from the account's stats (or the guest tip, chosen here). */
  tip: CoachTip;
}) {
  const t = useTranslations();

  const { pack: shell, content, account, openSignIn } = useMenuScreen();
  const userId = account.user?.id ?? null;

  const [practising, setPractising] = useState(false);
  const { setDirection } = useSoloSettings();

  // The hub is kept (hidden) while the practice duel it opened plays: come
  // back to it with the chooser closed.
  useLayoutEffect(() => () => setPractising(false), []);
  // A guest's tip is chosen here, from the lessons this browser has done
  // in the course (#1343); Stik waits until they are known.
  const lessons = useLessonsDone(shell.meta.id);
  const mine = tip.kind === "guest" ? guestTip(lessons) : tip;
  const line = mine && lineFor(mine, content, t);
  // A word tip waits for the pack's words; until then its strip and button
  // are laid out unseen with a stand-in word, so nothing moves when it comes.
  // A guest's waits as the new guest's line, the usual one.
  const shown = line ?? reserveFor(mine ?? { kind: "firstWords" }, shell, t);
  const action = tipAction(shown?.tip, t, {
    signIn: openSignIn,
    practise: () => setPractising(true),
    direction: setDirection,
  });

  return (
    <>
      <CoachBubble
        line={line}
        reserve={shown}
        action={action}
        className={`${c.strip} ${c.hub}`}
      />
      {practising && content && userId && (
        <PracticeChooser
          pack={content}
          userId={userId}
          onClose={() => setPractising(false)}
        />
      )}
    </>
  );
}
