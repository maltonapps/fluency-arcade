/**
 * Unit tests for the SEO texts: titles and descriptions built from the
 * game's name and the packs' languages.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DIFFICULTIES, GAME_NAME } from "@fluency-arcade/core/config/game";
import { en, type InterfaceText } from "@fluency-arcade/core/i18n/en";
import { ko } from "@fluency-arcade/core/i18n/ko";
import { coursesFor } from "@fluency-arcade/core/packs/index";
import { createTranslator } from "use-intl";

import {
  INDEXED_PATHS,
  indexedMetadata,
  languageList,
  learnGameMetadata,
  learnMetadata,
  seoCopy,
} from "./seo.ts";

const messages: InterfaceText = en;
const intl = { t: createTranslator({ locale: "en", messages }), locale: "en" };
const languages = ["Korean", "Spanish", "French"];

describe("languageList", () => {
  it("joins with commas and a final and, as the interface language does", () => {
    assert.equal(languageList(languages, "en"), "Korean, Spanish, and French");
    assert.equal(
      languageList(["Korean", "Spanish"], "en"),
      "Korean and Spanish",
    );
  });

  it("names one language alone", () => {
    assert.equal(languageList(["Korean"], "en"), "Korean");
  });
});

describe("seoCopy", () => {
  it("names every language in the home title and description", () => {
    const copy = seoCopy("Pixel Quiz", [...languages, "Japanese"], intl);

    assert.equal(
      copy.homeTitle,
      "Pixel Quiz · Arcade vocabulary games in Korean, Spanish, French, and Japanese",
    );
    assert.match(
      copy.descriptions["/"],
      /Korean, Spanish, French, and Japanese/,
    );
  });

  it("takes the game's name from its argument, so a rename changes every text", () => {
    const copy = seoCopy("Glyph Fight", languages, intl);

    assert.match(copy.homeTitle, /^Glyph Fight · /);
    assert.match(copy.descriptions["/"], /^Glyph Fight /);
    assert.match(copy.cardAlt, /^Glyph Fight: /);
    assert.doesNotMatch(JSON.stringify(copy), /Word Duel/);
  });

  it("names the ARCADE page's games", () => {
    const copy = seoCopy("Pixel Quiz", languages, intl);

    assert.equal(
      copy.descriptions["/arcade"],
      `Wordbies, Avalanche run, Dance-off, Ticket office, Letter soup, Red pen and Road signs: seven vocabulary arcade games, at ${DIFFICULTIES.length} difficulty levels.`,
    );
  });

  it("keeps every description to 150 characters or less, and each one different", () => {
    const copy = seoCopy(
      GAME_NAME,
      coursesFor("en").map((p) => p.target.name),
      intl,
    );

    for (const path of INDEXED_PATHS) {
      assert.ok(copy.descriptions[path].length <= 150, path);
    }

    assert.equal(
      new Set(Object.values(copy.descriptions)).size,
      INDEXED_PATHS.length,
    );
  });
});

describe("INDEXED_PATHS", () => {
  it("lists the Privacy Policy and Terms of Service, so the sitemap carries them", () => {
    assert.ok(INDEXED_PATHS.includes("/privacy"));
    assert.ok(INDEXED_PATHS.includes("/terms"));
    assert.ok(INDEXED_PATHS.includes("/credits"));
  });
});

describe("indexedMetadata", () => {
  const copy = seoCopy("Pixel Quiz", languages, intl);

  it("gives an area page its area name and canonical path, and the full title to previews", () => {
    const meta = indexedMetadata(copy, "/arcade", "Arcade");

    assert.equal(meta.title, "Arcade");
    assert.deepEqual(meta.alternates, { canonical: "/arcade" });
    assert.equal(meta.openGraph.title, "Arcade · Pixel Quiz");
    assert.equal(meta.openGraph.url, "/arcade");
  });

  it("gives / its whole title, untouched by the template", () => {
    const meta = indexedMetadata(copy, "/", copy.homeTitle);

    assert.deepEqual(meta.title, { absolute: copy.homeTitle });
    assert.equal(meta.openGraph.title, copy.homeTitle);
  });
});

describe("learnMetadata", () => {
  const copy = seoCopy("Pixel Quiz", languages, intl);

  it("gives each language page its own title, description and canonical path", () => {
    const korean = learnMetadata(copy, "Korean", { path: "/learn/korean" });
    const spanish = learnMetadata(copy, "Spanish", { path: "/learn/spanish" });

    assert.equal(
      korean.title,
      "Learn Korean vocabulary with arcade word games",
    );
    assert.deepEqual(korean.alternates, { canonical: "/learn/korean" });
    assert.equal(
      korean.openGraph.title,
      "Learn Korean vocabulary with arcade word games · Pixel Quiz",
    );
    assert.equal(korean.openGraph.url, "/learn/korean");
    assert.match(korean.description, /Korean/);
    assert.notEqual(korean.description, spanish.description);
  });

  it("names the page in each other language it has, for hreflang", () => {
    const languages = {
      ko: "/learn/english-for-korean-speakers",
      ja: "/learn/english-for-japanese-speakers",
    };
    const english = learnMetadata(copy, "English", {
      path: languages.ko,
      languages,
    });
    const game = learnGameMetadata(copy, "English", "wordbies", {
      path: `${languages.ko}/wordbies`,
      languages,
    });

    assert.deepEqual(english.alternates, {
      canonical: languages.ko,
      languages,
    });
    assert.deepEqual(game.alternates.languages, languages);
  });

  it("is in the course's base language for a course learned from another one", () => {
    const korean = seoCopy("Pixel Quiz", ["영어"], {
      t: createTranslator({ locale: "ko", messages: ko }),
      locale: "ko",
    });
    const page = learnMetadata(korean, "영어", { path: "/x" });

    assert.equal(page.title, "아케이드 단어 게임으로 영어 단어 배우기");
    assert.match(page.description, /영어/);
  });

  it("keeps the description to 150 characters or less", () => {
    for (const language of languages) {
      assert.ok(
        learnMetadata(copy, language, { path: "/learn/x" }).description
          .length <= 150,
        language,
      );
    }
  });
});

describe("learnGameMetadata", () => {
  const copy = seoCopy("Pixel Quiz", languages, intl);
  const games = ["wordbies", "typing-race", "listening", "numbers"] as const;

  it("titles each game page by its game, its language and what kind of game it is", () => {
    const dance = learnGameMetadata(copy, "Korean", "listening", {
      path: "/learn/korean/dance-off",
    });

    assert.equal(dance.title, "Dance-off: a Korean listening game");
    assert.equal(
      dance.openGraph.title,
      "Dance-off: a Korean listening game · Pixel Quiz",
    );
    assert.deepEqual(dance.alternates, {
      canonical: "/learn/korean/dance-off",
    });
    assert.equal(dance.openGraph.url, "/learn/korean/dance-off");
    assert.match(dance.description, /Korean listening game/);
    assert.match(dance.description, /Pixel Quiz/);
  });

  it("names each game's kind for search: word game, typing game, listening game, numbers practice", () => {
    assert.deepEqual(
      games.map(
        (g) => learnGameMetadata(copy, "Spanish", g, { path: "/x" }).title,
      ),
      [
        "Wordbies: a Spanish word game",
        "Avalanche run: a Spanish typing game",
        "Dance-off: a Spanish listening game",
        "Ticket office: Spanish numbers practice",
      ],
    );
  });

  it("gives every page its own description, of 160 characters or less", () => {
    const descriptions = languages.flatMap((language) =>
      games.map(
        (g) => learnGameMetadata(copy, language, g, { path: "/x" }).description,
      ),
    );

    assert.equal(new Set(descriptions).size, descriptions.length);

    for (const d of descriptions) {
      assert.ok(d.length <= 160, d);
    }
  });
});
