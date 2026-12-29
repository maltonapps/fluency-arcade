/**
 * Unit tests for the game app's screens the signed-in pages lead to.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { siteBack } from "@fluency-arcade/core/features/premium/premiumBack";

import {
  arcadeUrl,
  dailyUrl,
  homeUrl,
  languageUrl,
  lessonsUrl,
  practiceUrl,
  practiseUrl,
  premiumUrl,
} from "./gameApp.ts";

const app = {
  appUrl: "https://play.example.com",
  siteUrl: "https://site.example.com",
  packId: "ko-en",
};
const url = (path: string) => `https://play.example.com${path}`;

describe("premiumUrl", () => {
  it("leads to the game app's premium screen, naming the page BACK returns to", () => {
    const opened = new URL(
      premiumUrl(app, "/wordbook?topic=food&course=ko-en"),
    );

    assert.equal(opened.origin + opened.pathname, url("/premium"));
    assert.equal(opened.searchParams.get("course"), "ko-en");
    assert.equal(
      siteBack(opened.searchParams.get("from"), app.siteUrl),
      "https://site.example.com/wordbook?topic=food&course=ko-en",
    );
  });
});

describe("practiceUrl", () => {
  it("opens study mode on a deck's or a topic's words", () => {
    assert.equal(
      practiceUrl(app, { deck: "mixed" }),
      url("/study/session?deck=mixed&course=ko-en"),
    );
    assert.equal(
      practiceUrl(app, { topic: "food" }),
      url("/study/session?topic=food&course=ko-en"),
    );
  });

  it("opens the game that practises each weak way, at the game app's own addresses", () => {
    assert.deepEqual(
      (["toTarget", "toBase", "gap", "listening", "typing"] as const).map(
        (way) => practiceUrl(app, { way }),
      ),
      [
        url("/wordbies?direction=toTarget&course=ko-en"),
        url("/wordbies?direction=toBase&course=ko-en"),
        url("/study/session?type=gap-guard&course=ko-en"),
        url("/play/listening?course=ko-en"),
        url("/wordbies?difficulty=normal&course=ko-en"),
      ],
    );
  });
});

describe("the game app's screens", () => {
  it("opens its first screen, its games and its word lessons in the course", () => {
    assert.equal(homeUrl(app), url("/?course=ko-en"));
    assert.equal(arcadeUrl(app), url("/arcade?course=ko-en"));
    assert.equal(lessonsUrl(app), url("/study/lessons?course=ko-en"));
    assert.equal(dailyUrl(app), url("/daily?course=ko-en"));
    assert.equal(languageUrl(app), url("/language?course=ko-en"));
  });
});

describe("practiseUrl", () => {
  it("opens study mode on the deck, with the direction the due words are practised in", () => {
    assert.equal(
      practiseUrl(app, {
        deck: "due",
        handOff: { direction: "toBase", both: "both" },
      }),
      url("/study/session?deck=due&both=both&direction=toBase&course=ko-en"),
    );
    assert.equal(
      practiseUrl(app, {
        deck: "due",
        handOff: { direction: null, both: "both" },
      }),
      url("/study/session?deck=due&both=both&course=ko-en"),
    );
  });

  it("leaves the player's own direction alone with nothing due", () => {
    assert.equal(
      practiseUrl(app, { deck: "new", handOff: null }),
      url("/study/session?deck=new&course=ko-en"),
    );
  });
});
