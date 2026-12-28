import type { MissedLists } from "@fluency-arcade/core/features/study/missedLists";
import { promptKindFor } from "@fluency-arcade/core/game/minigames/shared/ids";
import { modeName } from "@fluency-arcade/core/game/modeName";
import type { Direction } from "@fluency-arcade/core/game/types";
import type {
  LanguageInfo,
  LanguagePack,
} from "@fluency-arcade/core/packs/types";

import type { PracticeKind } from "@/features/study/practiceLink";
import { minigamesFor, practiceCount } from "@/game/minigames";
import type { AnyMinigame } from "@/game/types";

import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";

/** One way to practise: a directional minigame's prompt kind or another minigame, with how many missed items it would ask. */
export type PracticeWay = {
  kind: PracticeKind;
  minigame: AnyMinigame;
  /** Word Strike's direction, as from and to languages; absent for a minigame without one. */
  languages?: readonly [LanguageInfo, LanguageInfo];
  /** "loading" until the account's missed list for this kind loads; null for a guest, who keeps none. */
  count: number | "loading" | null;
};

/**
 * Every way to practise in this pack, in registry order: Word Strike both
 * ways, Gap Guard when the pack has gap sentences, and Multiple choice. Counts come from the
 * account's missed lists (null for a guest).
 */
export function practiceWays(
  pack: LanguagePack,
  missed: MissedLists | null,
): PracticeWay[] {
  const { base, target } = pack.meta;
  const countOf = (minigame: AnyMinigame, direction: Direction) =>
    missed == null
      ? null
      : (practiceCount(minigame, pack, missed, direction) ?? "loading");

  return minigamesFor(pack).flatMap((minigame): PracticeWay[] => {
    if (!minigame.practiceItems) {
      return [];
    }

    if (!minigame.usesDirection) {
      return [
        { kind: minigame.id, minigame, count: countOf(minigame, "toTarget") },
      ];
    }

    return (
      [
        ["toTarget", base, target],
        ["toBase", target, base],
      ] as const
    ).map(([direction, from, to]) => ({
      kind: promptKindFor(minigame.id, direction),
      minigame,
      languages: [from, to] as const,
      count: countOf(minigame, direction),
    }));
  });
}

export const minigameName = (m: AnyMinigame, t: Translator) =>
  modeName(t, m.id);

/** A way's name, read out: "English to Korean", or the minigame's name. */
export const wayName = (way: PracticeWay, t: Translator) =>
  way.languages
    ? t("practice.directionWay", {
        from: way.languages[0].name,
        to: way.languages[1].name,
      })
    : minigameName(way.minigame, t);
