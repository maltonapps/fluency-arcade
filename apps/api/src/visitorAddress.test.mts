/**
 * Unit tests for the visitor's address on the website's own way in (#1521).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { it } from "node:test";

import { VISITOR_ADDRESS_HEADER } from "@fluency-arcade/core/lib/visitorAddress";

import { fromWebsite } from "./visitorAddress.ts";

const seen = (headers: Record<string, string>) =>
  fromWebsite(new Request("https://api.example/", { headers })).headers.get(
    "cf-connecting-ip",
  );

it("is the one the website passes on, whatever address the website's Worker has", () => {
  const passedOn = { [VISITOR_ADDRESS_HEADER]: "203.0.113.7" };

  assert.equal(seen(passedOn), "203.0.113.7");
  assert.equal(
    seen({ ...passedOn, "cf-connecting-ip": "2a06:98c0:3600::103" }),
    "203.0.113.7",
  );
});

it("is refused when the website passes none on, as everyone would be one visitor", () => {
  const nothing: Record<string, string>[] = [
    {},
    { [VISITOR_ADDRESS_HEADER]: "" },
  ];

  for (const passedOn of nothing) {
    assert.throws(
      () => seen({ ...passedOn, "cf-connecting-ip": "2a06:98c0:3600::103" }),
      { code: "NO_VISITOR_ADDRESS" },
    );
  }
});

it("leaves the rest of the request as it was", async () => {
  const request = fromWebsite(
    new Request("https://api.example/api/duels?a=1", {
      method: "POST",
      headers: { cookie: "a=b", [VISITOR_ADDRESS_HEADER]: "203.0.113.7" },
      body: "a duel",
    }),
  );

  assert.equal(request.method, "POST");
  assert.equal(request.url, "https://api.example/api/duels?a=1");
  assert.equal(request.headers.get("cookie"), "a=b");
  assert.equal(await request.text(), "a duel");
});
