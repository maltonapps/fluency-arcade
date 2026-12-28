/**
 * Unit tests for the Wordbook's URL, which names what the router caches.
 * The language pack is not in it: the server reads it from its cookie.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FIRST_SHOWN } from "@fluency-arcade/core/features/wordbook/shownGroups";
import { NO_FILTERS } from "@fluency-arcade/core/features/wordbook/wordbookFilter";

import {
  inPack,
  placeLinks,
  placeOf,
  readWordbookUrl,
  wordbookHref,
} from "./wordbookUrl.ts";

const paramsOf = (href: string) =>
  Object.fromEntries(new URL(href, "http://x").searchParams);

const PLAIN = {
  shown: FIRST_SHOWN,
  filters: NO_FILTERS,
  kind: "words" as const,
};

describe("wordbookHref", () => {
  it("leaves out each group at its first rows and no filters", () => {
    assert.equal(wordbookHref(PLAIN), "/wordbook");
  });

  it("names each group showing more, the search and each filter that is set", () => {
    assert.deepEqual(
      paramsOf(
        wordbookHref({
          shown: { ...FIRST_SHOWN, learning: 25 },
          kind: "words",
          filters: {
            ...NO_FILTERS,
            text: "café",
            game: "gap",
            tier: 2,
            topic: "food",
          },
        }),
      ),
      { learning: "25", q: "café", game: "gap", tier: "2", topic: "food" },
    );
  });

  it("names PHRASES as ?kind=phrases and leaves out WORDS", () => {
    assert.equal(
      wordbookHref({ ...PLAIN, kind: "phrases" }),
      "/wordbook?kind=phrases",
    );
  });
});

describe("readWordbookUrl", () => {
  it("reads what wordbookHref wrote", () => {
    const place = {
      shown: { ...FIRST_SHOWN, due: 25, solid: 45 },
      kind: "words" as const,
      filters: {
        ...NO_FILTERS,
        text: "gato",
        game: "match" as const,
        tier: 3,
        topic: "free-time" as const,
      },
    };

    assert.deepEqual(readWordbookUrl(paramsOf(wordbookHref(place))), place);
  });

  it("ignores old tabs, pages, ORDER, When and Run", () => {
    assert.deepEqual(
      readWordbookUrl({
        tab: "best",
        page: "3",
        order: "most",
        when: "7",
        run: "2",
      }),
      PLAIN,
    );
  });

  it("falls back on counts it can't read, never fewer than the first rows", () => {
    assert.deepEqual(
      readWordbookUrl({ due: "2", learning: "-4", new: "x", solid: "2.5" })
        .shown,
      FIRST_SHOWN,
    );
  });

  it("reads every game, Typing race too, ignores an unknown one, and cuts a long search", () => {
    const { filters } = readWordbookUrl({
      game: "typing",
      q: "a".repeat(500),
    });

    assert.equal(filters.game, "typing");
    assert.equal(readWordbookUrl({ game: "chess" }).filters.game, "all");
    assert.equal(filters.text.length, 100);
  });

  it("reads PHRASES, and WORDS for no kind or an unknown one", () => {
    const place = {
      ...PLAIN,
      kind: "phrases" as const,
      filters: { ...NO_FILTERS, text: "bill" },
    };

    assert.deepEqual(readWordbookUrl(paramsOf(wordbookHref(place))), place);
    assert.equal(readWordbookUrl({}).kind, "words");
    assert.equal(readWordbookUrl({ kind: "verbs" }).kind, "words");
  });

  it("reads WORDS while a topic is set, as only words carry topics", () => {
    assert.equal(
      readWordbookUrl({ kind: "phrases", topic: "food" }).kind,
      "words",
    );
  });

  it("reads a known topic and ignores an unknown one", () => {
    assert.equal(readWordbookUrl({ topic: "home" }).filters.topic, "home");
    assert.equal(readWordbookUrl({ topic: "space" }).filters.topic, "all");
  });
});

describe("inPack", () => {
  const offer = { tiers: [1, 2], topics: ["food", "home"] as const };

  it("keeps a tier and a topic the pack offers", () => {
    const filters = { ...NO_FILTERS, tier: 2, topic: "home" as const };

    assert.deepEqual(inPack(filters, offer), filters);
  });

  it("reads a tier or a topic the pack doesn't offer as ALL", () => {
    assert.deepEqual(
      inPack({ ...NO_FILTERS, game: "gap", tier: 9, topic: "travel" }, offer),
      { ...NO_FILTERS, game: "gap" },
    );
  });
});

describe("placeLinks", () => {
  const asked = {
    shown: { ...FIRST_SHOWN, learning: FIRST_SHOWN.learning + 20 },
    kind: "phrases" as const,
    filters: { ...NO_FILTERS, text: "gato" },
  };
  const links = placeLinks(asked, wordbookHref);

  it("clears the search and filters on the same kind", () => {
    assert.equal(links.clearHref, "/wordbook?kind=phrases");
  });

  it("switches kind with the search kept and each group at its first rows", () => {
    assert.equal(links.kindHref("words"), "/wordbook?q=gato");
  });

  it("shows more of one group, the others as they are", () => {
    const { shown, filters } = readWordbookUrl(paramsOf(links.moreHref("due")));

    assert.ok(shown.due > FIRST_SHOWN.due);
    assert.equal(shown.learning, asked.shown.learning);
    assert.equal(filters.text, "gato");
  });
});

describe("placeOf", () => {
  it("reads a difficulty and topic the pack doesn't offer as ALL", () => {
    const { filters } = placeOf(new URLSearchParams("tier=9&topic=food&q=a"), {
      tiers: [1, 2],
      topics: [],
    });

    assert.deepEqual(filters, { ...NO_FILTERS, text: "a" });
  });
});
