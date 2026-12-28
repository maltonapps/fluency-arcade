/**
 * What Better Auth switches on by itself only where it sees a production
 * server: the built Worker has it too (#1520).
 *
 *   pnpm test:api
 */
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { before, describe, it } from "node:test";

import { duelsAddress } from "@fluency-arcade/core/lib/apiAddresses";

import { newEmail, newPlayer, type Player } from "./players.mts";
import { API, ask, Client, NO_SECRET, type Server, SITE } from "./servers.mts";

/** The secret Better Auth falls back to when it is given none (its `utils/constants`): anyone can read it. */
const PUBLIC_SECRET = "better-auth-secret-12345678901234567890";

let player: Player;
let victim: Player;

before(async () => {
  [player, victim] = await Promise.all([newPlayer(API), newPlayer(API)]);
});

/** Cookies saying the victim is signed in, made as Better Auth makes them, by someone who knows `secret` and nothing else of theirs but their id. */
async function forgedCookie(secret: string) {
  const { body } = await player.client.send("GET", "/api/auth/get-session");
  const own = JSON.parse(body) as { session: object; user: object };
  const sign = (text: string, encoding: "base64" | "base64url") =>
    createHmac("sha256", secret).update(text).digest(encoding);
  const token = "made-up-session-token";
  const data = {
    session: { ...own.session, token, userId: victim.id },
    user: { ...own.user, id: victim.id },
    updatedAt: Date.now(),
    version: "1",
  };
  const expiresAt = Date.now() + 300_000;
  const copy = JSON.stringify({
    session: data,
    expiresAt,
    signature: sign(JSON.stringify({ ...data, expiresAt }), "base64url"),
  });

  return [
    `better-auth.session_token=${encodeURIComponent(`${token}.${sign(token, "base64")}`)}`,
    `better-auth.session_data=${Buffer.from(copy).toString("base64url")}`,
  ].join("; ");
}

const statusOf = async (server: Server, cookie: string) =>
  (await ask(server, { path: duelsAddress() }, cookie)).status;

describe("sign-in tries", () => {
  for (const server of [API, SITE]) {
    it(`are limited to three in ten seconds from one address on ${server.name}`, async () => {
      const wrong = { email: newEmail(), password: "not the password" };
      const from = (client: Client) =>
        client.send("POST", "/api/auth/sign-in/email", wrong);
      const client = new Client(server);
      const statuses: number[] = [];

      for (let i = 0; i < 4; i++) {
        statuses.push((await from(client)).status);
      }

      assert.deepEqual(statuses, [401, 401, 401, 429]);
      assert.equal((await from(new Client(server))).status, 401);
    });
  }
});

describe("a forged session", () => {
  it("is refused when it is signed with Better Auth's public secret", async () => {
    // The same forgery with the real secret gets in, so it is the secret that stops it.
    const secret = process.env.BETTER_AUTH_SECRET ?? "";

    assert.equal(await statusOf(API, await forgedCookie(secret)), 200);
    assert.equal(await statusOf(API, await forgedCookie(PUBLIC_SECRET)), 401);
  });

  it("gets nothing from a Worker with no secret, which answers no one", async () => {
    const forged = await forgedCookie(PUBLIC_SECRET);

    for (const path of [
      duelsAddress(),
      "/api/auth/get-session",
      "/api/account/premium",
      "/api/nope",
    ]) {
      const answer = await ask(NO_SECRET, { path }, forged);

      assert.equal(answer.status, 500, path);
      assert.equal(answer.body, "", path);
    }
  });
});

describe("a sign-in that failed at the provider", () => {
  it("is sent on, not shown Better Auth's own page, as on today's site", async () => {
    const path = "/api/auth/error?error=access_denied";
    const seen = async (server: Server) => {
      const { status, headers, body } = await ask(server, { path });

      return { status, location: headers.get("location"), body };
    };
    const api = await seen(API);

    assert.deepEqual(api, await seen(SITE));
    assert.deepEqual(api, {
      status: 302,
      location: "/?error=access_denied",
      body: "",
    });
  });
});
