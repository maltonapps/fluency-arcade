import type { WeakWayKind } from "@fluency-arcade/core/features/wordbook/weakWay";
import type { InterfaceLang } from "@fluency-arcade/core/i18n/interfaceLangs";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import type { ComponentProps, ElementType } from "react";

import type { Translator } from "../../i18n/translator.ts";

/** What a finding offers to practise: the words of a deck, a topic, or a weak way of answering. */
export type Practice =
  { deck: "mixed" | "slow" } | { topic: Topic } | { way: WeakWayKind };

export type SiteLink = ElementType<ComponentProps<"a"> & { href: string }>;

/**
 * What a website gives the Progress page it shows: the page's language with
 * its text, its links, and where rounds and the premium screen are.
 */
export interface ProgressSite {
  lang: InterfaceLang;
  /** The interface text in `lang`. */
  t: Translator;
  /** A link to another page. */
  Link: SiteLink;
  /** A link to this page in another window or breakdown (`progressHref`): the page stays where it is scrolled. */
  SwitchLink: SiteLink;
  practiceHref: (practice: Practice) => string;
  /** The premium screen, whose BACK returns to `from`, a path and query of this site. */
  premiumHref: (from: string) => string;
}
