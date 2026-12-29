import type { DueItem } from "@fluency-arcade/core/features/wordbook/dueToday";
import type { GroupedEntry } from "@fluency-arcade/core/features/wordbook/wordbook";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import type { ComponentType, ReactNode } from "react";

import type { ProgressSite, SiteLink } from "../progress-page/progressSite.ts";
import type { WordbookNav } from "./wordbookNav.ts";

/** One item of a label's group. */
export interface RowProps {
  site: WordbookSite;
  nav: WordbookNav;
  id: string;
  pack: LanguagePack;
  entry: GroupedEntry;
  /** When the labels were worked out, for the comes-back line. */
  at: Date;
}

export interface PractiseProps {
  pack: LanguagePack;
  /** Every DUE item, whatever the search and filters show. */
  due: readonly DueItem[];
  className: string;
  children: ReactNode;
}

/** What a website gives the Wordbook it shows: its links, where the pages around it are, and how a row's stats are read. */
export interface WordbookSite extends Pick<
  ProgressSite,
  "Link" | "premiumHref"
> {
  /** A link to another place in the Wordbook (`WordbookNav`): the page stays where it is scrolled, a press plays the click UI sound, and an aria-disabled one leads nowhere. */
  PlaceLink: SiteLink;
  /** A `RowView` with its item's stats. */
  Row: ComponentType<RowProps>;
  /** PRACTISE's link to study mode's options board, on the deck and direction `practiseLink` says. */
  PractiseLink: ComponentType<PractiseProps>;
  galleryHref: string;
  progressHref: string;
  arcadeHref: string;
  lessonsHref: string;
  /** An item's word stats page, opened from the Wordbook `list` (`listOf`). */
  wordHref: (itemId: string, list: string) => string;
}
