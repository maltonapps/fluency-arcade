import { WORDBOOK } from "@fluency-arcade/core/config/game";
import {
  type BookKind,
  kindWith,
} from "@fluency-arcade/core/features/wordbook/bookKinds";
import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { FIRST_SHOWN } from "@fluency-arcade/core/features/wordbook/shownGroups";
import type { WordbookGroups } from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  isFiltering,
  NO_FILTERS,
  packTiers,
  type WordbookFilters,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { offeredTopics } from "@fluency-arcade/core/game/minigames/shared/topicWords";
import { useRouter, useSearchParams } from "next/navigation";
import { type MouseEvent, useOptimistic, useState, useTransition } from "react";

import { writeMemory } from "@/features/wordbook/wordbookMemory";
import {
  inPack,
  type PackOffer,
  readWordbookUrl,
  wordbookHref,
  type WordbookPlace,
} from "@/features/wordbook/wordbookUrl";

import { useEscape } from "@fluency-arcade/web-ui/lib/useEscape.ts";

import { useBook } from "./useBook";

/** The URL's place, with a Difficulty or Topic the pack doesn't offer read as ALL. */
function placeOf(params: URLSearchParams, offer: PackOffer): WordbookPlace {
  const { shown, kind, filters } = readWordbookUrl(Object.fromEntries(params));

  return { shown, kind, filters: inPack(filters, offer) };
}

/**
 * The Wordbook's URL (`wordbookHref`): each group's shown rows, WORDS or
 * PHRASES, the search and filters. SHOW 20 MORE, the WORDS / PHRASES switch
 * and CLEAR FILTERS are links to their URL, which
 * the router prefetches and caches like any link. The search box and filters
 * can't be links, so they navigate from here: what they ask for shows at
 * once (`asked`) while `book`, what the server sent, stays, dimmed. While the
 * search or a filter is on, the server sends every item once, and the
 * search, filters, switch and SHOW 20 MORE change only the URL (Next keeps
 * `useSearchParams` in step), with no server call each key. The search and
 * filters are remembered for the pack in this browser. The open row is the
 * browser's alone, never in the URL: opening one renders nothing on the
 * server, and Escape closes it.
 */
export function useWordbookNav({ book }: { book: WordbookGroups | null }) {
  const { pack } = useBook();
  const router = useRouter();
  const tiers = packTiers(pack);
  const topics = offeredTopics(pack, "words");
  const [loading, startLoading] = useTransition();
  const [asked, setAsked] = useOptimistic(
    placeOf(useSearchParams(), { tiers, topics }),
  );
  const id = pack.meta.id;
  /** Whether the server sent every item, so the browser filters and shows more of them itself. */
  const listed = book?.whole === true;
  /** Whether a change to this place stays in the browser: its matches are here already. */
  const local = (p: WordbookPlace) => isFiltering(p.filters) && listed;
  const [opened, setOpened] = useState<{ itemId: string; at: string } | null>(
    null,
  );
  /** Where a row opened: a new search, filter or kind closes it, SHOW 20 MORE doesn't. */
  const filtersAt = wordbookHref({ ...asked, shown: FIRST_SHOWN });
  const open = opened?.at === filtersAt ? opened.itemId : null;

  // Escape closes an open row before the top bar's Escape would leave the page.
  useEscape(
    () => {
      setOpened(null);
    },
    { enabled: open !== null, inner: true },
  );

  const go = (next: WordbookPlace) => {
    const href = wordbookHref(next);

    if (local(next)) {
      window.history.replaceState(null, "", href);

      return;
    }

    startLoading(() => {
      setAsked(next);
      router.replace(href, { scroll: false });
    });
  };

  /** Pushes a link's place without the server while every match is here already. */
  const stayLocal = (e: MouseEvent, href: string) => {
    if (local(asked)) {
      e.preventDefault();
      window.history.pushState(null, "", href);
    }
  };

  const kindHref = (kind: BookKind) =>
    wordbookHref({ ...asked, shown: FIRST_SHOWN, kind });

  const moreHref = (label: Label) =>
    wordbookHref({
      ...asked,
      shown: {
        ...asked.shown,
        [label]: asked.shown[label] + WORDBOOK.groupMore,
      },
    });

  return {
    asked,
    /** A search or filter change is loading (a link's own load dims its group through CSS). */
    loading,
    tiers,
    /** The Topic filter's choices after ALL: the topics the pack offers; none in a pack with no tags. */
    topics,
    /** Whether the rows on screen come from every item, filtered in the browser. */
    listed,
    // Typing and filter toggles replace the URL, so Back doesn't step through each one.
    refine: (filters: WordbookFilters) => {
      go({ shown: FIRST_SHOWN, kind: kindWith(asked.kind, filters), filters });
      writeMemory(id, filters);
    },
    /** CLEAR FILTERS' link: the plain Wordbook, on the same kind. */
    clearHref: wordbookHref({
      shown: FIRST_SHOWN,
      kind: asked.kind,
      filters: NO_FILTERS,
    }),
    /** Following CLEAR FILTERS forgets the search and filters. */
    forget: () => writeMemory(id, null),
    moreHref,
    /** SHOW 20 MORE's press: while filtered, every match is here already, so it changes only the URL. */
    onMore: (e: MouseEvent, label: Label) => {
      stayLocal(e, moreHref(label));
    },
    /** The switch's link to a kind: its groups at their first rows, the search and filters kept. */
    kindHref,
    /** The switch's press: while filtered, both kinds are here already, so it changes only the URL. */
    onKind: (e: MouseEvent, kind: BookKind) => {
      stayLocal(e, kindHref(kind));
    },
    /** The item whose row is open, or null. */
    open,
    /** A row's press: opens it, or closes it when it is the open one. */
    toggle: (itemId: string) => {
      setOpened(open === itemId ? null : { itemId, at: filtersAt });
    },
  };
}

export type WordbookNav = ReturnType<typeof useWordbookNav>;
