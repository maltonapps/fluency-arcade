/**
 * Unit tests for reading the reset link's return to the hub.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { RESET_PATH } from "@fluency-arcade/core/features/account/emailPanel";

import { hubPath, parseResetReturn } from "./resetReturn.ts";

describe("parseResetReturn", () => {
  it("opens CHOOSE A NEW PASSWORD with the link's token", () => {
    assert.deepEqual(parseResetReturn("?reset=1&token=abc"), {
      token: "abc",
      panel: { mode: "reset", notice: null },
    });
  });

  it("opens FORGOT PASSWORD? when the link ran out", () => {
    assert.deepEqual(parseResetReturn("?reset=1&error=INVALID_TOKEN"), {
      token: null,
      panel: { mode: "forgot", notice: "linkExpired" },
    });
  });

  it("reads nothing from any other address", () => {
    assert.equal(parseResetReturn(""), null);
    assert.equal(parseResetReturn("?link=google&error=x"), null);
  });

  it("reads the address the reset link is sent back to", () => {
    const back = new URL(RESET_PATH, "https://example.com");

    back.searchParams.set("token", "t");
    assert.equal(parseResetReturn(back.search)?.token, "t");
  });
});

describe("hubPath", () => {
  it("keeps the reset link's return through the language step", () => {
    assert.equal(hubPath("?reset=1&token=abc"), "/?reset=1&token=abc");
    assert.equal(
      hubPath("?reset=1&error=INVALID_TOKEN"),
      "/?reset=1&error=INVALID_TOKEN",
    );
  });

  it("drops everything else", () => {
    assert.equal(
      hubPath("?reset=1&token=abc&next=evil"),
      "/?reset=1&token=abc",
    );
    assert.equal(hubPath("?token=abc"), "/");
    assert.equal(hubPath(""), "/");
    assert.equal(hubPath(42), "/");
  });
});
