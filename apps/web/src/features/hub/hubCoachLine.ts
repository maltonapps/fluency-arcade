// Relative imports, so `node --test` can load it (hubCoachLine.test.mts).
import {
  withNote,
  withWord,
  WORD_SLOT,
} from "@fluency-arcade/core/features/coach/coachParts";
import { modeName } from "@fluency-arcade/core/game/modeName";
import { type LangText, langText } from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack, PackShell } from "@fluency-arcade/core/packs/types";

import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";

import type { CoachLine } from "../coach/CoachBubble.tsx";
import type { CoachTip } from "../coach/coachTip.ts";

/**
 * A tip's pack word by its item id: the target word, or undefined once the
 * pack no longer has the item. Null while the pack's words haven't loaded.
 */
type WordOf = ((itemId: string) => LangText | undefined) | null;

/**
 * Stands in for the pack word while the pack's words load: about a short
 * word's width. The coach lays it out unseen, so the strip is reserved at
 * about the tip's height before the word is there.
 */
const STAND_IN = "\u00a0".repeat(10);

/**
 * A tip that names a pack word: its copy with the word in it (in player ink
 * when `good`), and the word's note after it. Null while the pack's words
 * haven't loaded; a nudge if the item is gone (ids never go away, ADR 0007).
 */
function wordLine(
  tip: CoachTip & { itemId: string; note: string | null },
  wordOf: WordOf,
  line: Omit<CoachLine, "text">,
  copy: string,
  t: Translator,
  good = false,
): CoachLine | null {
  if (!wordOf) {
    return null;
  }

  const found = wordOf(tip.itemId);

  if (!found) {
    return lineWith({ kind: "nudge" }, null, null, t);
  }

  const word = { ...found, good };

  return { ...line, text: withNote(withWord(copy, word), tip.note) };
}

/**
 * What Stik says for a hub tip. Null while the tip names a pack word (or the
 * pack's language) and the pack hasn't loaded.
 */
export const lineFor = (
  tip: CoachTip,
  pack: LanguagePack | null,
  t: Translator,
): CoachLine | null =>
  lineWith(
    tip,
    pack &&
      ((itemId) => {
        const item = findItem(pack, itemId);

        return item && langText(pack.meta.target, item.target);
      }),
    pack?.meta.target.name ?? null,
    t,
  );

/**
 * The tip as it will read once the pack's words load, with a stand-in for its
 * word, to size the coach until then.
 */
export const reserveFor = (tip: CoachTip, shell: PackShell, t: Translator) =>
  lineWith(
    tip,
    () => langText(shell.meta.target, STAND_IN),
    shell.meta.target.name,
    t,
  );

/** A hub tip's line, with its word and language name from these; null while either is. */
function lineWith(
  tip: CoachTip,
  wordOf: WordOf,
  language: string | null,
  t: Translator,
): CoachLine | null {
  switch (tip.kind) {
    case "guest":
      return { tip, pose: "wave", text: [t("coach.guest")] };
    case "firstWords":
      return { tip, pose: "wave", text: [t("coach.firstWords")] };
    case "welcome":
      return { tip, pose: "wave", text: [t("coach.welcome")] };
    case "missed":
      return wordLine(
        tip,
        wordOf,
        { tip, pose: "shrug" },
        tip.count === 1
          ? t("coach.missedOnce", WORD_SLOT)
          : t("coach.missed", { ...WORD_SLOT, n: tip.count }),
        t,
      );
    case "streak":
      return {
        tip,
        pose: "cheer",
        text: [
          tip.days === 1
            ? t("coach.streakOne")
            : t("coach.streak", { n: tip.days }),
        ],
      };
    case "gotDown":
      return wordLine(
        tip,
        wordOf,
        { tip, pose: "cheer" },
        tip.count === 1
          ? t("coach.gotDownOne", WORD_SLOT)
          : t("coach.gotDown", { ...WORD_SLOT, n: tip.count }),
        t,
        true,
      );
    case "untried":
      return {
        tip,
        pose: "wave",
        text: [
          t("coach.untried", {
            game: modeName(t, tip.minigameId),
          }),
        ],
      };
    case "direction":
      return language
        ? {
            tip,
            pose: "idle",
            text: [
              t(
                tip.weaker === "toTarget"
                  ? "coach.weakerToTarget"
                  : "coach.weakerToBase",
                { language },
              ),
            ],
          }
        : null;
    case "slow":
      return wordLine(
        tip,
        wordOf,
        { tip, pose: "idle" },
        t("coach.slow", { ...WORD_SLOT, n: tip.seconds }),
        t,
      );
    case "best":
      return {
        tip,
        pose: "cheer",
        text: [
          t("coach.best", {
            game: modeName(t, tip.minigameId),
            n: tip.score,
          }),
        ],
      };
    case "nudge":
      return { tip, pose: "idle", text: [t("coach.nudge")] };
  }
}
