/**
 * Unit tests for the addresses of the new website's Wordbook: its place, the
 * open row and the course.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { FIRST_SHOWN } from "@fluency-arcade/core/features/wordbook/shownGroups";
import { NO_FILTERS } from "@fluency-arcade/core/features/wordbook/wordbookFilter";

import {
  openedIn,
  readsAgain,
  wordbookPlaceHref,
  wordStatsHref,
} from "./wordbookPlaces.ts";

const plain = {
  shown: FIRST_SHOWN,
  kind: "words" as const,
  filters: NO_FILTERS,
};
const searched = { ...plain, filters: { ...NO_FILTERS, text: "gato" } };
const url = (path: string) => new URL(path, "https://site.example.com");

describe("wordbookPlaceHref", () => {
  it("names the search, the open row and the course the address asked for", () => {
    assert.equal(wordbookPlaceHref(plain, null, null), "/wordbook");
    assert.equal(
      wordbookPlaceHref(searched, null, "es-en"),
      "/wordbook?q=gato&course=es-en",
    );
    assert.equal(
      wordbookPlaceHref(plain, "sí&no", "es-en"),
      "/wordbook?open=s%C3%AD%26no&course=es-en",
    );
  });

  it("is read back by openedIn", () => {
    const href = wordbookPlaceHref(searched, "sí&no", "es-en");

    assert.equal(openedIn(url(href).searchParams), "sí&no");
    assert.equal(openedIn(url("/wordbook?open=").searchParams), null);
    assert.equal(openedIn(url("/wordbook").searchParams), null);
  });
});

describe("readsAgain", () => {
  const again = (from: string, to: string) => readsAgain(url(from), url(to));

  it("keeps what was read through a search, a filter and an opened row", () => {
    assert.equal(again("/wordbook", "/wordbook?q=g"), false);
    assert.equal(
      again("/wordbook?q=g&course=es-en", "/wordbook?open=x&course=es-en"),
      false,
    );
  });

  it("keeps a word's answers through another range or game, and reads another word's", () => {
    const word = "/wordbook/words/a?course=es-en";

    assert.equal(again(word, `${word}&range=7d&games=word-strike`), false);
    assert.equal(again(word, "/wordbook/words/b?course=es-en"), true);
  });

  it("reads again for another course, and for RETRY, which stays where it is", () => {
    assert.equal(
      again("/wordbook?course=es-en", "/wordbook?course=fr-en"),
      true,
    );
    assert.equal(again("/wordbook?q=g", "/wordbook?q=g"), true);
  });
});

describe("wordStatsHref", () => {
  it("names the course and the item, whatever is in its id", () => {
    const { pathname, searchParams } = url(wordStatsHref("ko-en", "산.a/b&c"));

    assert.equal(pathname, "/wordbook/stats");
    assert.equal(searchParams.get("course"), "ko-en");
    assert.equal(searchParams.get("item"), "산.a/b&c");
  });
});
