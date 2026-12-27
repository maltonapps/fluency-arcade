/**
 * Unit tests for the app's first screen's choice: signed out, between the
 * language step and sign-in (#1341); signed in, between the language
 * step, the level check and the hub (#792).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  asksPlayed,
  firstScreen,
  levelCheckToKeep,
  signedOutScreen,
} from "./firstScreen.ts";

/** A new account on the Korean pack, which has made-up words, with no game yet. */
const NEW = {
  packId: "ko-en",
  accountId: "ana",
  levelCheck: null,
  played: false,
} as const;

describe("signedOutScreen", () => {
  it("is the language step with no language chosen on the device", () => {
    assert.equal(signedOutScreen(null), "/start");
  });

  it("is sign-in once a language is chosen on the device", () => {
    assert.equal(signedOutScreen("ko-en"), "/sign-in");
  });
});

describe("firstScreen", () => {
  it("is the language step until a language is chosen", () => {
    assert.equal(firstScreen({ ...NEW, packId: null }), "language");
  });

  it("is the level check for an account with no game yet", () => {
    assert.equal(firstScreen(NEW), "check");
  });

  it("is the hub once this device has had the check", () => {
    assert.equal(firstScreen({ ...NEW, levelCheck: "done" }), "hub");
  });

  it("is the hub for an account that has played", () => {
    assert.equal(firstScreen({ ...NEW, played: true }), "hub");
  });

  it("is the hub at once for the account remembered as having played", () => {
    assert.equal(
      firstScreen({ ...NEW, levelCheck: "played:ana", played: "loading" }),
      "hub",
    );
  });

  it("is still the level check for a second account with no game yet", () => {
    const second = {
      ...NEW,
      accountId: "ben",
      levelCheck: "played:ana",
    } as const;

    assert.equal(firstScreen({ ...second, played: "loading" }), "loading");
    assert.equal(firstScreen(second), "check");
  });

  it("waits while it asks whether the account has played", () => {
    assert.equal(firstScreen({ ...NEW, played: "loading" }), "loading");
  });

  it("is the hub when asking fails, never forcing the check", () => {
    assert.equal(firstScreen({ ...NEW, played: "failed" }), "hub");
  });
});

describe("asksPlayed", () => {
  it("asks only when the answer could show the check", () => {
    assert.equal(asksPlayed(NEW), true);
    assert.equal(asksPlayed({ ...NEW, packId: null }), false);
    assert.equal(asksPlayed({ ...NEW, levelCheck: "done" }), false);
    assert.equal(asksPlayed({ ...NEW, levelCheck: "played:ana" }), false);
    assert.equal(asksPlayed({ ...NEW, levelCheck: "played:ben" }), true);
  });

  it("has nobody to ask about as the session ends", () => {
    assert.equal(asksPlayed({ ...NEW, accountId: null }), false);
  });
});

describe("levelCheckToKeep", () => {
  it("remembers the account once the server says it has played", () => {
    assert.equal(levelCheckToKeep({ ...NEW, played: true }), "played:ana");
  });

  it("remembers nothing for an account with no game yet, or with no answer", () => {
    for (const played of [false, "loading", "failed"] as const) {
      assert.equal(levelCheckToKeep({ ...NEW, played }), null);
    }
  });

  it("remembers a second account that has played in place of the first", () => {
    assert.equal(
      levelCheckToKeep({
        ...NEW,
        accountId: "ben",
        levelCheck: "played:ana",
        played: true,
      }),
      "played:ben",
    );
  });

  it("leaves a level check finished or skipped on this device as it is", () => {
    assert.equal(
      levelCheckToKeep({ ...NEW, levelCheck: "done", played: true }),
      null,
    );
  });
});
