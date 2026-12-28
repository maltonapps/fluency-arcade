/**
 * The Progress page's findings (#1414): TROUBLE WORDS and WEAK SPOTS, from
 * the read behind the Wordbook's boards. A part with nothing to show is
 * left out, and so is a card with no parts.
 */
import { findItem, getPackShell } from "../../packs/index.ts";
import type { Item, LanguagePack, PackShell } from "../../packs/types.ts";
import type { TroubleWord } from "./troubleWords.ts";
import type { FocusToday, LockedFindings, WeakSpot } from "./wordbook.ts";

/** WEAK SPOTS' parts, each null when it has nothing to show. */
export type WeakSpots = Pick<FocusToday, WeakSpot>;

export type Findings = {
  /** TROUBLE WORDS' rows; none leaves its card out. */
  trouble: TroubleWord[];
  /** Null when every part is, which leaves WEAK SPOTS out. */
  spots: WeakSpots | null;
  /** For a free account: the parts shown locked, in the rest's place. */
  locked?: LockedFindings;
};

/** What the two cards show in `pack`: an item it doesn't have (a server with a newer pack than the app's) is left out. */
export function findingsOf(
  pack: LanguagePack,
  today: FocusToday | null,
): Findings {
  if (!today) {
    return { trouble: [], spots: null };
  }

  const has = (itemId: string) => Boolean(findItem(pack, itemId));
  const { weakTopic, weakWay, mixedUp, slow } = today;
  const spots = {
    weakTopic,
    weakWay,
    mixedUp: mixedUp?.itemIds.every(has) ? mixedUp : null,
    slow: slow && has(slow.slowest.itemId) ? slow : null,
  };

  return {
    trouble: today.trouble.filter((word) => has(word.itemId)),
    spots: Object.values(spots).some((part) => part !== null) ? spots : null,
    ...(today.locked && { locked: today.locked }),
  };
}

/** A pack with only the items its findings name: all their cards show, and little enough to send a browser. */
export type FoundPack = PackShell & { items: Item[] };

export function foundPack(
  pack: LanguagePack,
  { trouble, spots }: Findings,
): FoundPack {
  const ids = new Set([
    ...trouble.map((word) => word.itemId),
    ...(spots?.mixedUp?.itemIds ?? []),
    ...(spots?.slow ? [spots.slow.slowest.itemId] : []),
  ]);

  return {
    ...getPackShell(pack.meta.id),
    items: [...ids].flatMap((id) => findItem(pack, id) ?? []),
  };
}
