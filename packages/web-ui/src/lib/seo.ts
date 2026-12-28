import { DIFFICULTIES } from "@fluency-arcade/core/config/game";
import type { ArcadeGame } from "@fluency-arcade/core/features/arcade/arcadeGames";
import { modeName } from "@fluency-arcade/core/game/modeName";

import type { Translator } from "../i18n/translator.ts";

/** The fixed pages search engines index, as canonical paths; with the language pages and their game pages (`learnPaths`, `learnGamePaths`), everything else is noindex or blocked. */
export const INDEXED_PATHS = [
  "/",
  "/arcade",
  "/privacy",
  "/terms",
  "/credits",
] as const;
export type IndexedPath = (typeof INDEXED_PATHS)[number];

/** "Korean, Spanish, and French", in the interface language `locale`. */
export const languageList = (names: readonly string[], locale: string) =>
  new Intl.ListFormat(locale, { type: "conjunction" }).format(names);

/**
 * Every SEO text, built from the game's name and the target languages of
 * the packs in the registry (ADR 0001), so a rename or a new pack updates
 * them all. `t` and `locale` are the interface language's: titles,
 * descriptions and share cards are in the static shell, so the default one.
 */
export function seoCopy(
  game: string,
  languageNames: readonly string[],
  { t, locale }: { t: Translator; locale: string },
) {
  const languages = languageList(languageNames, locale);

  return {
    game,
    homeTitle: t("seo.homeTitle", { game, languages }),
    tagline: t("seo.tagline", { languages }),
    cardAlt: t("seo.cardAlt", { game, languages }),
    descriptions: {
      "/": t("seo.homeDescription", { game, languages }),
      "/arcade": t("seo.arcadeDescription", {
        wordbies: t("wordbies.title"),
        typingRace: t("modes.typing-race"),
        listening: t("modes.listening"),
        numbers: t("modes.numbers"),
        letterSoup: t("letterSoup.title"),
        redPen: t("redPen.title"),
        roadSigns: t("roadSigns.title"),
        difficulties: DIFFICULTIES.length,
      }),
      "/privacy": t("seo.privacyDescription", { game }),
      "/terms": t("seo.termsDescription", { game }),
      "/credits": t("seo.creditsDescription", { game }),
    } satisfies Record<IndexedPath, string>,
    /** A language's public page (`/learn/korean`), by the target language's name in `t`'s language. */
    learn: (language: string) => ({
      title: t("seo.learnTitle", { language }),
      description: t("seo.learnDescription", {
        game,
        language,
        difficulties: DIFFICULTIES.length,
      }),
    }),
    /** A language game page (`/learn/korean/dance-off`), by the language's name in `t`'s language and the game. */
    learnGame: (language: string, id: ArcadeGame) => {
      const name = modeName(t, id);
      const kind = t(`seo.learnGameKinds.${id}`, { language });

      return {
        title: t("seo.learnGameTitle", { game: name, kind }),
        description: t("seo.learnGameDescription", {
          game: name,
          kind,
          site: game,
          lead: t(`learn.gameLeads.${id}`, { language }),
        }),
      };
    },
  };
}

export type SeoCopy = ReturnType<typeof seoCopy>;

/** The share card's size (`src/app/opengraph-image.tsx`), which link previews read from the tags. */
export const SHARE_CARD = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  type: "image/png",
} as const;

/**
 * An indexed page's metadata: its title, description and canonical path.
 * An area page gives its area name and the root layout's title template
 * adds the game's name; `/` gives the whole home title. Open Graph and
 * Twitter are given in full, share card included, because a page's object
 * replaces the layout's.
 */
export function indexedMetadata(
  copy: SeoCopy,
  path: IndexedPath,
  title: string,
): PageMetadata {
  return pageMetadata(
    copy,
    path,
    path === "/" ? { absolute: title } : title,
    copy.descriptions[path],
  );
}

/** A language page's addresses: its own, and every page of it in another language, by language code (hreflang). */
interface LearnPaths {
  path: string;
  languages?: Record<string, string>;
}

/** A language's public page's metadata (`/learn/korean`), titled like an area page. */
export function learnMetadata(
  copy: SeoCopy,
  language: string,
  { path, languages }: LearnPaths,
): PageMetadata {
  const { title, description } = copy.learn(language);

  return pageMetadata(copy, path, title, description, languages);
}

/** A language game page's metadata (`/learn/korean/dance-off`), titled like an area page. */
export function learnGameMetadata(
  copy: SeoCopy,
  language: string,
  game: ArcadeGame,
  { path, languages }: LearnPaths,
): PageMetadata {
  const { title, description } = copy.learnGame(language, game);

  return pageMetadata(copy, path, title, description, languages);
}

/**
 * A page's head tags as data: what Next.js takes as its `Metadata`, and the
 * new website turns into React Router's (`headTags`). Paths are the site's
 * own, made whole with its address where they are written.
 */
export interface PageMetadata {
  /** A name the site's own is added to, or the whole title. */
  title: string | { absolute: string };
  description: string;
  alternates: {
    canonical: string;
    /** The page in other languages, by language code (hreflang). */
    languages?: Record<string, string>;
  };
  openGraph: ShareTags & { type: "website"; siteName: string; url: string };
  twitter: ShareTags & { card: "summary_large_image" };
}

/** What a shared link shows. */
interface ShareTags {
  title: string;
  description: string;
  images: (typeof SHARE_CARD & { alt: string })[];
}

function pageMetadata(
  copy: SeoCopy,
  path: string,
  title: string | { absolute: string },
  description: string,
  languages?: Record<string, string>,
): PageMetadata {
  const { game } = copy;
  const fullTitle =
    typeof title === "string" ? `${title} · ${game}` : title.absolute;
  const images = [{ ...SHARE_CARD, alt: copy.cardAlt }];

  return {
    title,
    description,
    alternates: languages
      ? { canonical: path, languages }
      : { canonical: path },
    openGraph: {
      type: "website",
      siteName: game,
      title: fullTitle,
      description,
      url: path,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images,
    },
  };
}
