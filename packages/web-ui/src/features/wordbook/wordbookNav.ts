import type { BookKind } from "@fluency-arcade/core/features/wordbook/bookKinds";
import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { WordbookFilters } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import type { MouseEvent } from "react";

import type { PackOffer, PlaceLinks, WordbookPlace } from "./wordbookUrl.ts";

/** Where the player is in the Wordbook, as a website's address says, and how they move in it. */
export interface WordbookNav extends PackOffer, PlaceLinks {
  /** What the player asked for, shown at once. */
  asked: WordbookPlace;
  /** Whether what they asked for is still being read (a link's own read dims its group through CSS). */
  loading: boolean;
  /** Whether the rows on screen come from every item, filtered in the browser. */
  listed: boolean;
  /** A new search or filter. */
  refine: (filters: WordbookFilters) => void;
  /** Following CLEAR FILTERS. */
  onClear?: () => void;
  /** SHOW 20 MORE's press. */
  onMore?: (e: MouseEvent, label: Label) => void;
  /** The WORDS / PHRASES switch's press. */
  onKind?: (e: MouseEvent, kind: BookKind) => void;
  /** The item whose row is open, or null. */
  open: string | null;
  /** Whether a press opened it, so it plays its opening: a page shown again has it at its full height at once. */
  pressed: boolean;
  /** A row's press: opens it, or closes it when it is the open one. */
  toggle: (itemId: string) => void;
  /** The list on screen, as a word stats page's address carries it (`listOf`). */
  list: string;
}
