/**
 * Unit tests for what an error report keeps (#1521, ADR 0020).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { withoutPlayer } from "./reports.ts";

const PRIVATE = /player@example|sword|203\.0\.113|token|Seoul|Failed.*params/;

/** A report with something of the player's in every part that could hold it. */
const full = () => ({
  type: undefined,
  message: "Email to player@example.com refused",
  transaction: "POST /api/auth/*",
  user: {
    id: "account-1",
    email: "player@example.com",
    ip_address: "203.0.113.7",
  },
  request: {
    url: "https://www.example/api/auth/reset-password/a-reset-token",
    data: '{"password":"sword"}',
    cookies: { session: "token" },
  },
  extra: { arguments: [{ email: "player@example.com" }] },
  breadcrumbs: [{ message: "Email not sent: player@example.com" }],
  contexts: {
    culture: { timezone: "Asia/Seoul" },
    trace: { trace_id: "t", span_id: "s" },
  },
  exception: {
    values: [
      { type: "NeonDbError", value: "relation does not exist" },
      {
        type: "Error",
        value:
          'Failed query: select 1 from "user" where "email" = $1\nparams: player@example.com,two\nlines of sword',
      },
    ],
  },
});

describe("an error report", () => {
  it("holds nothing of the player's but the account id", () => {
    const report = withoutPlayer(full());

    assert.doesNotMatch(JSON.stringify(report), PRIVATE);
    assert.deepEqual(report.user, { id: "account-1" });
  });

  it("still says what went wrong and where", () => {
    const report = withoutPlayer(full());

    assert.equal(report.transaction, "POST /api/auth/*");
    assert.deepEqual(
      report.exception?.values?.map(({ value }) => value),
      [
        "relation does not exist",
        'Failed query: select 1 from "user" where "email" = $1',
      ],
    );
    assert.equal(report.message, "Email to <email> refused");
  });

  it("names no one for a guest", () => {
    assert.equal(withoutPlayer({ ...full(), user: {} }).user, undefined);
  });
});
