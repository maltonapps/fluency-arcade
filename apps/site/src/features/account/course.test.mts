/**
 * Unit tests for the course a signed-in page shows: the address's, else the
 * cookie's, else the default.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DEFAULT_PACK_ID } from "@fluency-arcade/core/config/game";

import { courseOf } from "./course.ts";
import { withCourse } from "./courseLink.ts";

const at = (query: string, cookie?: string, origin = "https://site.example") =>
  courseOf(
    new Request(`${origin}/wordbook/progress${query}`, {
      headers: cookie ? { cookie } : {},
    }),
  );

describe("courseOf", () => {
  it("is the default with neither an address's nor a cookie's, and keeps nothing", () => {
    assert.deepEqual(at(""), {
      packId: DEFAULT_PACK_ID,
      asked: null,
      setCookie: null,
    });
  });

  it("is the cookie's, among other cookies, and writes nothing", () => {
    assert.deepEqual(at("?window=3m", "a=b; wd-pack=es-en; c=d=e"), {
      packId: "es-en",
      asked: null,
      setCookie: null,
    });
  });

  it("is the address's over the cookie's, and is remembered for a year", () => {
    assert.deepEqual(at("?course=fr-en", "wd-pack=es-en"), {
      packId: "fr-en",
      asked: "fr-en",
      setCookie:
        "wd-pack=fr-en; Max-Age=31536000; Path=/; HttpOnly; SameSite=Lax; Secure",
    });
  });

  it("writes a cookie a plain http address can keep", () => {
    assert.ok(
      !at(
        "?course=fr-en",
        undefined,
        "http://127.0.0.1:4173",
      ).setCookie?.includes("Secure"),
    );
  });

  it("leaves out a course nobody offers, from either", () => {
    const { packId, setCookie } = at("?course=xx-yy", "wd-pack=es-en");

    assert.deepEqual([packId, setCookie], ["es-en", null]);
    assert.equal(at("?course=", "wd-pack=<b>").packId, DEFAULT_PACK_ID);
  });
});

describe("withCourse", () => {
  it("keeps the course an address named in the page's own links", () => {
    assert.equal(
      withCourse("/wordbook/progress?window=3m", "fr-en"),
      "/wordbook/progress?window=3m&course=fr-en",
    );
    assert.equal(withCourse("/wordbook", "fr-en"), "/wordbook?course=fr-en");
  });

  it("adds nothing when the address named none", () => {
    assert.equal(withCourse("/wordbook", null), "/wordbook");
  });
});
