import { kindWith } from "@fluency-arcade/core/features/wordbook/bookKinds";
import { FIRST_SHOWN } from "@fluency-arcade/core/features/wordbook/shownGroups";
import { packTiers } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { offeredTopics } from "@fluency-arcade/core/game/minigames/shared/topicWords";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { startTransition, useOptimistic, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";

import { writeMemory } from "@fluency-arcade/web-ui/features/wordbook/wordbookMemory.ts";
import type { WordbookNav } from "@fluency-arcade/web-ui/features/wordbook/wordbookNav.ts";
import {
  placeLinks,
  placeOf,
  wordbookHref,
  type WordbookPlace,
} from "@fluency-arcade/web-ui/features/wordbook/wordbookUrl.ts";
import { listOf } from "@fluency-arcade/web-ui/features/wordbook/wordStatsPageUrl.ts";

import { COURSE_PARAM } from "../account/courseLink";
import { openedIn, wordbookPlaceHref } from "./wordbookPlaces";

/** Which list a place shows, however many of its rows. */
const listAt = (place: WordbookPlace) =>
  wordbookHref({ ...place, shown: FIRST_SHOWN });

/**
 * The Wordbook's place, all of it in the address: each group's shown rows,
 * WORDS or PHRASES, the search, the filters and the open row. The browser
 * has every item, so no change reads anything (`readsAgain`). What the player
 * types or presses shows at once, before the router has moved. A new search,
 * filter or kind closes the open row; SHOW 20 MORE keeps it.
 */
export function useWordbookNav(
  pack: LanguagePack,
  /** Whose search and filters the browser remembers. */
  account: string,
): WordbookNav {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const tiers = packTiers(pack);
  const topics = offeredTopics(pack, "words");
  const [{ asked, open }, setAsked] = useOptimistic({
    asked: placeOf(params, { tiers, topics }),
    open: openedIn(params),
  });
  const [pressed, setPressed] = useState<string | null>(null);
  const course = params.get(COURSE_PARAM);

  const hrefOf = (place: WordbookPlace) =>
    wordbookPlaceHref(
      place,
      listAt(place) === listAt(asked) ? open : null,
      course,
    );

  /** Replaces the address, so Back doesn't step through each letter or row. */
  const go = (place: WordbookPlace, row: string | null) => {
    startTransition(async () => {
      setAsked({ asked: place, open: row });
      await navigate(wordbookPlaceHref(place, row, course), {
        replace: true,
        preventScrollReset: true,
      });
    });
  };

  return {
    asked,
    loading: false,
    listed: true,
    tiers,
    topics,
    refine: (filters) => {
      go(
        { shown: FIRST_SHOWN, kind: kindWith(asked.kind, filters), filters },
        null,
      );
      writeMemory(pack.meta.id, filters, account);
    },
    ...placeLinks(asked, hrefOf),
    /** Following CLEAR FILTERS forgets the search and filters. */
    onClear: () => {
      writeMemory(pack.meta.id, null, account);
    },
    open,
    pressed: open === pressed,
    list: listOf(params.toString()),
    toggle: (itemId) => {
      const row = open === itemId ? null : itemId;

      setPressed(row);
      go(asked, row);
    },
  };
}
