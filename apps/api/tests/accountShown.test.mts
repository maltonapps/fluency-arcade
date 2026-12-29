/**
 * Better Auth's own changes to an account reach only the one the page shows
 * (#1566): named in `PLAYED_AS_HEADER`, another account that is signed in
 * is refused, on the API and on today's site.
 *
 *   pnpm test:api tests/accountShown.test.mts
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { beforeEach, describe, it } from "node:test";

import * as schema from "@fluency-arcade/server/schema";
import { eq } from "drizzle-orm";

import { newPlayer, type Player } from "./players.mts";
import { API, ask, newVisitor, SITE, testDb } from "./servers.mts";

const REFUSED = [412, '{"reason":"another-account"}'];

const db = testDb();

for (const server of [API, SITE]) {
  describe(`a change on the account page, asked of ${server.name}`, () => {
    let shown: Player;
    let other: Player;

    beforeEach(async () => {
      shown = await newPlayer(server);
      other = await newPlayer(server);
    });

    /** Asks for a change with `session`, as the account `playedAs` or naming nobody. */
    const change = (
      session: Player,
      path: string,
      body: object,
      playedAs?: string,
    ) =>
      ask(
        server,
        { method: "POST", path: `/api/auth/${path}`, body, playedAs },
        session.token,
        { ...newVisitor(), origin: server.url },
      );

    const exists = async ({ id }: Player) =>
      (await db.$count(schema.user, eq(schema.user.id, id))) === 1;

    /** Links Google to the account, and gives its row's id. */
    async function withGoogle({ id: userId }: Player) {
      const id = randomUUID();

      await db.insert(schema.account).values({
        id,
        accountId: randomUUID(),
        providerId: "google",
        userId,
      });

      return id;
    }

    const isLinked = async (id: string) =>
      (await db.$count(schema.account, eq(schema.account.id, id))) === 1;

    it("DELETE ACCOUNT deletes nothing when another account is signed in", async () => {
      const { status, body } = await change(other, "delete-user", {}, shown.id);

      assert.deepEqual(
        [await exists(shown), await exists(other)],
        [true, true],
      );
      assert.deepEqual([status, body], REFUSED);
    });

    it("DELETE ACCOUNT deletes the account shown", async () => {
      const { status } = await change(shown, "delete-user", {}, shown.id);

      assert.equal(status, 200);
      assert.deepEqual(
        [await exists(shown), await exists(other)],
        [false, true],
      );
    });

    it("DELETE ACCOUNT deletes the one signed in when it names nobody, as installed apps send it", async () => {
      const { status } = await change(shown, "delete-user", {});

      assert.equal(status, 200);
      assert.equal(await exists(shown), false);
    });

    it("a signed-out request is still answered 401, named or not", async () => {
      for (const playedAs of [shown.id, undefined]) {
        const { status } = await ask(
          server,
          {
            method: "POST",
            path: "/api/auth/delete-user",
            body: {},
            playedAs,
          },
          "",
          { ...newVisitor(), origin: server.url },
        );

        assert.equal(status, 401);
      }
    });

    it("LINK leaves for the provider only as the account shown, or naming nobody", async () => {
      const link = { provider: "google", callbackURL: "/account" };
      const refused = await change(other, "link-social", link, shown.id);

      assert.deepEqual([refused.status, refused.body], REFUSED);
      assert.equal(
        (await change(shown, "link-social", link, shown.id)).status,
        200,
      );
      assert.equal((await change(shown, "link-social", link)).status, 200);
    });

    it("UNLINK unlinks only from the account shown, or naming nobody", async () => {
      const kept = await withGoogle(other);
      const refused = await change(
        other,
        "unlink-account",
        { accountId: kept },
        shown.id,
      );

      assert.equal(await isLinked(kept), true);
      assert.deepEqual([refused.status, refused.body], REFUSED);

      for (const playedAs of [shown.id, undefined]) {
        const accountId = await withGoogle(shown);
        const { status } = await change(
          shown,
          "unlink-account",
          { accountId },
          playedAs,
        );

        assert.equal(status, 200);
        assert.equal(await isLinked(accountId), false);
      }
    });
  });
}
