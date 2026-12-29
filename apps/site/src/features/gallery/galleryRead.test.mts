/**
 * Unit tests for the gallery's read, against an API that answers by cookie:
 * whose pictures a page gets, and what a failed read leaves.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";

import { accountApi } from "../account/accountApi.ts";
import { readGallery } from "./galleryRead.ts";

const topicsOf = (met: number) => [
  { topic: "food", words: 40, met, painted: 0 },
];

/** Two accounts told apart by how many food words each has met. */
const MET: Record<string, number> = { ann: 11, bob: 22 };

const readAs = (name: string) =>
  accountApi(
    new Request("https://site.example.com/wordbook/gallery", {
      headers: { cookie: `better-auth.session_token=${name}` },
    }),
    "https://api.example.com",
  );

let asked: string[] = [];

beforeEach(() => {
  asked = [];
  mock.method(console, "error", () => undefined);
  mock.method(globalThis, "fetch", async (address: URL, init: RequestInit) => {
    const name = new Headers(init.headers).get("cookie")?.split("=").at(1);

    asked.push(address.pathname);
    // The first asked answers last, so two pages' answers cross.
    await new Promise((done) => setTimeout(done, 20 / asked.length));

    return name && name in MET
      ? Response.json({ topics: topicsOf(MET[name]) })
      : new Response(null, { status: 401 });
  });
});

afterEach(() => {
  mock.restoreAll();
});

describe("readGallery", () => {
  it("gives two players who ask at once each their own pictures, and reads nothing else", async () => {
    assert.deepEqual(
      await Promise.all(
        ["ann", "bob"].map((name) => readGallery(readAs(name), "ko-en")),
      ),
      [topicsOf(11), topicsOf(22)],
    );
    assert.deepEqual(asked, [
      "/api/packs/ko-en/gallery",
      "/api/packs/ko-en/gallery",
    ]);
  });

  it("is failed when the API refuses", async () => {
    assert.equal(await readGallery(readAs("nobody"), "ko-en"), "failed");
  });
});
