/**
 * Unit tests for a signed-in page read again with no connection.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { after, before, describe, it, mock } from "node:test";

import { isLost, orLost } from "./lostConnection.ts";

const page = { lang: "ko", title: "단어장" };

before(() => {
  mock.method(console, "error", () => undefined);
  Object.assign(globalThis, {
    document: { documentElement: { lang: "ko" }, title: "단어장" },
  });
});

after(() => {
  Reflect.deleteProperty(globalThis, "document");
});

describe("orLost", () => {
  it("gives what the server sent", async () => {
    const read = await orLost(() => Promise.resolve(page));

    assert.equal(read, page);
    assert.equal(isLost(read), false);
  });

  it("keeps the page's language and title when nothing came back", async () => {
    const read = await orLost(() => Promise.reject(new TypeError("offline")));

    assert.deepEqual(read, { lost: true, ...page });
    assert.equal(isLost(read), true);
  });

  it("lets the server's redirect through", async () => {
    const redirect = new Response(null, { status: 302 });

    await assert.rejects(
      // eslint-disable-next-line @typescript-eslint/prefer-promise-reject-errors -- as React Router hands a redirect on.
      orLost(() => Promise.reject(redirect)),
      (thrown) => thrown === redirect,
    );
  });
});
