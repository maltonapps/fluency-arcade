import type { ArcadeGame } from "@fluency-arcade/core/features/arcade/arcadeGames";
import type { InterfaceLang } from "@fluency-arcade/core/i18n/interfaceLangs";
import type { ComponentProps, ElementType, ReactNode } from "react";

import type { Translator } from "../../i18n/translator.ts";

/** What PLAY starts, and how its control looks. */
export interface PlayProps {
  packId: string;
  /** The game to open; none on a language page, whose PLAY opens the app. */
  game?: ArcadeGame;
  className: string;
  children: ReactNode;
}

/** A grammar point to play, and how its control looks. */
export interface GrammarStartProps {
  packId: string;
  grammarId: string;
  className: string;
  children: ReactNode;
}

/**
 * What a website gives the Learn screens it shows: the page's language with
 * its text, and the three things each site does its own way (its links, and
 * starting a game).
 */
export interface LearnSite {
  /** The page's language: its course's base language (`learnLang`). */
  lang: InterfaceLang;
  /** The interface text in `lang`. */
  t: Translator;
  Link: ElementType<ComponentProps<"a"> & { href: string }>;
  /** Draws PLAY's control round its label. */
  play: (props: PlayProps) => ReactNode;
  /** Draws the control that plays a grammar point, round the point. */
  startGrammar: (props: GrammarStartProps) => ReactNode;
}
