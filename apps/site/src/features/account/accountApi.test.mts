/**
 * Unit tests for what the website sends the API of a visitor's request.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";

import { accountApi } from "./accountApi.ts";

afterEach(() => mock.restoreAll());

/** The headers the API gets when a visitor with `cookie` opens a page. */
async function sentFor(cookie: string) {
  const get = mock.method(globalThis, "fetch", () =>
    Promise.resolve(Response.json({})),
  );

  await accountApi(
    new Request("https://site.example/", { headers: { cookie } }),
    "https://api.example",
  )("/api/x", () => true);

  return get.mock.calls[0].arguments[1]?.headers;
}

describe("accountApi", () => {
  it("sends the session's cookies and no other", async () => {
    assert.deepEqual(
      await sentFor(
        "wd-pack=ko-en; __Secure-better-auth.session_token=a.b%3D; other-better-auth.session_token=x; __Secure-better-auth.session_data=c; better-auth.state=d",
      ),
      {
        accept: "application/json",
        cookie:
          "__Secure-better-auth.session_token=a.b%3D; __Secure-better-auth.session_data=c",
      },
    );
    assert.deepEqual(await sentFor("better-auth.session_token=a"), {
      accept: "application/json",
      cookie: "better-auth.session_token=a",
    });
  });

  it("sends no cookie for a visitor with no session", async () => {
    assert.deepEqual(await sentFor("wd-pack=ko-en"), {
      accept: "application/json",
    });
  });
});
