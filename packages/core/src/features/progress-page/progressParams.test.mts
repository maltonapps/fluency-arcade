/**
 * Unit tests for the Progress page's switches as an address names them
 * (#596, #606): the window, 4 WEEKS when it is missing or unknown; the
 * breakdown table's switch (#605), SKILL for players and GAME for the
 * installed app's route reads when missing or unknown (#604).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { BREAKDOWNS, SHOWN_BREAKDOWNS } from "./breakdown.ts";
import { namesPremium, readBy, readWindow } from "./progressParams.ts";

describe("readWindow", () => {
  it("reads the window, 4 WEEKS when missing or unknown", () => {
    assert.equal(readWindow({ window: "3m" }), "3m");
    assert.equal(readWindow({ window: ["all", "3m"] }), "all");
    assert.equal(readWindow({}), "4w");
    assert.equal(readWindow({ window: "1y" }), "4w");
  });
});

describe("readBy", () => {
  it("reads the breakdown, the fallback given when missing or unknown", () => {
    assert.equal(
      readBy({ by: "difficulty" }, SHOWN_BREAKDOWNS, "skill"),
      "difficulty",
    );
    assert.equal(
      readBy({ by: ["prompt", "skill"] }, SHOWN_BREAKDOWNS, "skill"),
      "prompt",
    );
    assert.equal(readBy({}, SHOWN_BREAKDOWNS, "skill"), "skill");
    assert.equal(readBy({ by: "tier" }, SHOWN_BREAKDOWNS, "skill"), "skill");
  });

  it("shows SKILL for an old GAME link, as players no longer have GAME", () => {
    assert.equal(readBy({ by: "game" }, SHOWN_BREAKDOWNS, "skill"), "skill");
  });

  it("keeps answering GAME, its default, for the app builds already installed", () => {
    assert.equal(readBy({ by: "game" }, BREAKDOWNS, "game"), "game");
    assert.equal(readBy({}, BREAKDOWNS, "game"), "game");
    assert.equal(readBy({ by: "skill" }, BREAKDOWNS, "game"), "skill");
  });

  it("falls back for a switch the pack doesn't offer, TOPIC in a pack with no offered topics", () => {
    assert.equal(
      readBy({ by: "topic" }, ["skill", "difficulty", "prompt"], "skill"),
      "skill",
    );
  });
});

describe("namesPremium", () => {
  it("is true for a link to another window than 4 WEEKS, or to a breakdown", () => {
    assert.equal(namesPremium({ window: "3m" }), true);
    assert.equal(namesPremium({ window: ["all"] }), true);
    assert.equal(namesPremium({ by: "topic" }), true);
    assert.equal(namesPremium({ by: "skill" }), true);
    assert.equal(namesPremium({ by: "game" }), true);
  });

  it("is false for the page itself, and for a name it doesn't know", () => {
    assert.equal(namesPremium({}), false);
    assert.equal(namesPremium({ window: "4w" }), false);
    assert.equal(namesPremium({ window: "1y", by: "tier" }), false);
  });
});
