/**
 * What the Worker does beside answering (#1521): an email goes out after the
 * answer, and an error is reported with the account's id and nothing else of
 * the player's (ADR 0020). This file stands in for Resend and Sentry.
 *
 *   pnpm test:api
 */
import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { after, before, beforeEach, describe, it } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";

import { duelsAddress } from "@fluency-arcade/core/lib/apiAddresses";

import {
  newEmail,
  newPlayer,
  PASSWORD,
  type Player,
  wordStrike,
} from "./players.mts";
import {
  type Answer,
  API,
  ask,
  FAILING,
  newVisitor,
  SHARED,
  STAND_INS_URL,
} from "./servers.mts";

const EMAIL_TAKES_MS = 1_500;
const WAIT_MS = 10_000;

type Report = {
  user?: unknown;
  transaction?: string;
  exception?: { values: { type: string; value: string }[] };
};

/** The whole of each error report sent, as it was sent, and the emails taken so far. */
const reports: string[] = [];
const emails: string[] = [];
let resendRefuses = false;

const standIns = createServer((request, response) => {
  void (async () => {
    let body = "";

    for await (const chunk of request) {
      body += String(chunk);
    }

    if (request.url?.startsWith("/emails")) {
      await sleep(EMAIL_TAKES_MS);
      emails.push(body);
      response.writeHead(resendRefuses ? 422 : 200, {
        "content-type": "application/json",
      });
      response.end(
        JSON.stringify(
          resendRefuses
            ? {
                name: "validation_error",
                statusCode: 422,
                message: `Can't send to ${body}`,
              }
            : { id: "an-email" },
        ),
      );
    } else {
      reports.push(body);
      response.end("{}");
    }
  })();
});

/** Waits for the first of `list` that `wanted` picks; it starts empty for each test. */
async function next(
  list: string[],
  wanted: (one: string) => boolean = Boolean,
) {
  const giveUpAt = Date.now() + WAIT_MS;

  for (;;) {
    const found = list.find(wanted);

    if (found) {
      return found;
    }

    assert.ok(Date.now() < giveUpAt, "nothing arrived");
    await sleep(50);
  }
}

/** The error in a report: Sentry sends lines of JSON, a header before each part. */
const errorIn = (report: string) =>
  report
    .split("\n")
    .filter((line) => line.startsWith("{"))
    .map((line) => JSON.parse(line) as Report)
    .find((part) => part.exception) ?? {};

/** The report of an error while answering `route`: one from the test before may still arrive. */
const reportOf = (route: string) =>
  next(reports, (report) => errorIn(report).transaction === route);

before(async () => {
  standIns.listen(Number(new URL(STAND_INS_URL).port));
  await once(standIns, "listening");
});

after(() => standIns.close());

beforeEach(() => {
  reports.length = 0;
  emails.length = 0;
  resendRefuses = false;
});

const signUp = (email: string) =>
  ask(
    SHARED,
    {
      method: "POST",
      path: "/api/auth/sign-up/email",
      body: { name: "Test Player", email, password: PASSWORD },
    },
    "",
    { ...newVisitor(), origin: SHARED.url },
  );

describe("an email", () => {
  it("is sent whole after the answer has gone", async () => {
    const email = newEmail();
    const { status } = await signUp(email);

    assert.equal(status, 200);
    assert.deepEqual(emails, []);
    assert.match(await next(emails), new RegExp(email));
  });

  it("that can't be sent is reported, without the address it was for", async () => {
    const email = newEmail();

    resendRefuses = true;
    assert.equal((await signUp(email)).status, 200);

    // Other checks ask this Worker at the same time, and its refusals to them are reported too.
    const report = await next(reports, (one) =>
      one.includes("Resend refused the confirm email"),
    );

    assert.ok(!report.includes(email));
  });
});

describe("an error report", () => {
  let player: Player;

  before(async () => {
    player = await newPlayer(API);
  });

  /** Fails if `report` holds anything the player sent or is known by. */
  function assertPrivate(
    report: string,
    visitor: ReturnType<typeof newVisitor>,
    sent: string[],
  ) {
    const cookies = [...player.client.jar].flat();

    for (const secret of [
      player.email,
      "Test Player",
      ...Object.values(visitor),
      ...cookies,
      ...sent,
    ]) {
      assert.ok(!report.includes(secret), `it holds ${secret}`);
    }
  }

  it("holds the account's id and nothing else of the player's", async () => {
    const visitor = newVisitor();
    const duel = wordStrike({ rounds: 8 });
    const answers = duel.rounds.flatMap(({ given }) => given ?? []);
    const answer: Answer = await ask(
      FAILING,
      {
        method: "POST",
        path: `${duelsAddress()}?from=a-private-page`,
        body: duel,
      },
      player.client.cookie,
      { ...visitor, "user-agent": "a-private-browser" },
    );

    assert.equal(answer.status, 500);
    assert.equal(answer.body, "");
    assert.ok(answers.length > 0);

    const report = await reportOf("POST /api/duels");
    const { user, exception } = errorIn(report);

    assertPrivate(report, visitor, [
      duel.id,
      ...answers,
      "a-private-page",
      "a-private-browser",
    ]);
    assert.deepEqual(user, { id: player.id });
    assert.ok(exception?.values.some(({ value }) => value !== ""));
  });

  it("of a sign-in holds no email and no password, and names no one", async () => {
    const visitor = newVisitor();
    const password = "a private password";

    const { status } = await ask(
      FAILING,
      {
        method: "POST",
        path: "/api/auth/sign-in/email",
        body: { email: player.email, password },
      },
      "",
      { ...visitor, origin: FAILING.url },
    );

    assert.equal(status, 500);

    const report = await reportOf("POST /api/auth/*");

    assertPrivate(report, visitor, [password]);
    assert.equal(errorIn(report).user, undefined);
  });

  it("of a password reset holds no token", async () => {
    const visitor = newVisitor();
    const token = "a-private-reset-token";

    await ask(
      FAILING,
      { path: `/api/auth/reset-password/${token}?callbackURL=%2F` },
      "",
      visitor,
    );
    assertPrivate(await reportOf("GET /api/auth/*"), visitor, [token]);
  });
});
