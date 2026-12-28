/**
 * Unit tests for the word stats page's URL (#647): the time range and the
 * games chosen for the compare chart, left out at their defaults.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  chipHref,
  listBack,
  listOf,
  readItemId,
  readList,
  wordStatsHref,
  wordStatsPath,
} from "./wordStatsPageUrl.ts";

const KEYS = ["wordbies", "matching-pairs.toBase", "word-strike.toTarget"];

describe("wordStatsHref", () => {
  it("leaves out 30 DAYS and every game chosen", () => {
    assert.equal(
      wordStatsHref("w-12", "30d", KEYS, KEYS, ""),
      "/wordbook/words/w-12",
    );
  });

  it("names another range and the games chosen", () => {
    assert.equal(
      wordStatsHref(
        "w-12",
        "7d",
        ["wordbies", "word-strike.toTarget"],
        KEYS,
        "",
      ),
      "/wordbook/words/w-12?range=7d&games=wordbies%2Cword-strike.toTarget",
    );
  });
});

describe("chipHref", () => {
  it("turns a chosen game off", () => {
    assert.equal(
      chipHref("w-12", "30d", KEYS, KEYS, "wordbies", ""),
      "/wordbook/words/w-12?games=matching-pairs.toBase%2Cword-strike.toTarget",
    );
  });

  it("turns a game back on, back to the plain URL when all are on", () => {
    assert.equal(
      chipHref(
        "w-12",
        "all",
        ["wordbies", "word-strike.toTarget"],
        KEYS,
        "matching-pairs.toBase",
        "",
      ),
      "/wordbook/words/w-12?range=all",
    );
  });

  it("has no link for the last game on", () => {
    assert.equal(
      chipHref("w-12", "30d", ["wordbies"], KEYS, "wordbies", ""),
      null,
    );
  });
});

describe("readItemId", () => {
  it("reads the item id the route hands over percent-encoded, and its own link writes", () => {
    assert.equal(
      readItemId("el-compa%C3%B1ero.partner"),
      "el-compañero.partner",
    );
    assert.equal(readItemId("la-ventana.window"), "la-ventana.window");
  });

  it("reads no item from a broken encoding", () => {
    assert.equal(readItemId("bad%E0%A4%A"), null);
  });
});

describe("the Wordbook list a word stats page came from", () => {
  it("keeps the list's search, filters and shown rows, in the Wordbook's own order", () => {
    assert.equal(
      listOf("tier=2&q=gato&learning=25&x=1"),
      "learning=25&q=gato&tier=2",
    );
  });

  it("is empty for the plain list", () => {
    assert.equal(listOf(""), "");
  });

  it("rides on MORE ›, the range switch and the chips", () => {
    const list = "q=gato";

    assert.equal(
      wordStatsPath("w-12", list),
      "/wordbook/words/w-12?list=q%3Dgato",
    );
    assert.equal(
      wordStatsHref("w-12", "7d", KEYS, KEYS, list),
      "/wordbook/words/w-12?range=7d&list=q%3Dgato",
    );
    assert.equal(
      chipHref("w-12", "30d", KEYS, KEYS, "wordbies", list),
      "/wordbook/words/w-12?games=matching-pairs.toBase%2Cword-strike.toTarget&list=q%3Dgato",
    );
  });

  it("is read back from the URL, so BACK goes to that list", () => {
    const list = readList({ list: "q=gato&learning=25" });

    assert.equal(listBack(list), "/wordbook?learning=25&q=gato");
    assert.equal(listBack(readList({})), "/wordbook");
  });

  it("never leads BACK out of the Wordbook", () => {
    assert.equal(
      listBack(readList({ list: "//evil.example/?q=1" })),
      "/wordbook",
    );
  });
});
