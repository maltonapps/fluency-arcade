/**
 * One sign-in for all our sites (#1521): with a parent domain set, a browser
 * signed in at `www` is signed in at `play`; the cookie it may still hold
 * from before, for `www` only, is never read.
 *
 *   pnpm test:api
 */
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import { newPlayer, PASSWORD, type Player } from "./players.mts";
import {
  API,
  ask,
  newVisitor,
  type Server,
  SHARED,
  SHARED_PLAY,
} from "./servers.mts";

/** A browser's cookies as it keeps them: one with a `Domain` is sent to every site under it, one without only to the site that set it. */
class Browser {
  private readonly kept = new Map<string, { name: string; value: string }>();
  private readonly visitor = newVisitor();

  /** Keeps a cookie `server` set; `line` is its `Set-Cookie`. */
  keep(server: Server, line: string) {
    const [, name = "", value = ""] = /^([^=]+)=([^;]*)/.exec(line) ?? [];
    const domain = /; domain=([^;]+)/i.exec(line)?.[1];
    const place = domain ? `.${domain}` : new URL(server.url).hostname;
    const key = `${place} ${name}`;

    if (/; max-age=0(;|$)/i.test(line)) {
      this.kept.delete(key);
    } else {
      this.kept.set(key, { name, value });
    }
  }

  private cookieFor(server: Server) {
    const { hostname } = new URL(server.url);

    return [...this.kept]
      .filter(([key]) => {
        const [place = ""] = key.split(" ");

        return place.startsWith(".")
          ? hostname.endsWith(place)
          : hostname === place;
      })
      .map(([, { name, value }]) => `${name}=${value}`)
      .join("; ");
  }

  async send(server: Server, method: string, path: string, body?: object) {
    const answer = await ask(
      server,
      { method, path, body },
      this.cookieFor(server),
      { ...this.visitor, origin: server.url },
    );

    for (const line of answer.cookies) {
      this.keep(server, line);
    }

    return answer;
  }

  async signIn(server: Server, { email }: Player) {
    const { status, body } = await this.send(
      server,
      "POST",
      "/api/auth/sign-in/email",
      { email, password: PASSWORD },
    );

    assert.equal(status, 200, body);
  }

  async signOut(server: Server) {
    const { status } = await this.send(
      server,
      "POST",
      "/api/auth/sign-out",
      {},
    );

    assert.equal(status, 200);
  }

  /** The account signed in at each site, by the session read and by a route of ours; null for none. */
  async accounts() {
    const at = async (server: Server) => {
      const { body } = await this.send(server, "GET", "/api/auth/get-session");
      const session = JSON.parse(body) as { user: { id: string } } | null;
      const { status } = await this.send(server, "GET", "/api/duels");

      assert.equal(status, session ? 200 : 401);

      return session?.user.id ?? null;
    };

    return { www: await at(SHARED), play: await at(SHARED_PLAY) };
  }
}

let player: Player;
let browser: Browser;

beforeEach(async () => {
  player = await newPlayer(API);
  browser = new Browser();
});

const NOBODY = { www: null, play: null };

describe("one sign-in", () => {
  for (const [first, second] of [
    [SHARED, SHARED_PLAY],
    [SHARED_PLAY, SHARED],
  ] as const) {
    it(`made at ${first.name} holds at both, and ends at both from ${second.name}`, async () => {
      await browser.signIn(first, player);
      assert.deepEqual(await browser.accounts(), {
        www: player.id,
        play: player.id,
      });

      await browser.signOut(second);
      assert.deepEqual(await browser.accounts(), NOBODY);
    });
  }

  it("is refused from a site that isn't ours", async () => {
    const { email } = player;
    const from = async (origin: string) =>
      (
        await ask(
          SHARED,
          {
            method: "POST",
            path: "/api/auth/sign-in/email",
            body: { email, password: PASSWORD },
          },
          "a=b",
          { ...newVisitor(), origin },
        )
      ).status;

    assert.equal(await from(SHARED_PLAY.url), 200);
    // Under the same parent domain, and still not one we named.
    assert.equal(await from("http://other.localtest.me:8791"), 403);
    assert.equal(await from("https://example.com"), 403);
  });
});

describe("a browser with the older cookie, for www only", () => {
  /** What it holds from before: the session's cookie and its five-minute copy. */
  function holdOlder(from: Player) {
    for (const [name, value] of from.client.jar) {
      browser.keep(SHARED, `${name}=${value}; Path=/`);
    }
  }

  it("is asked to sign in once, at both sites alike", async () => {
    holdOlder(player);
    assert.deepEqual(await browser.accounts(), NOBODY);

    await browser.signIn(SHARED_PLAY, player);
    assert.deepEqual(await browser.accounts(), {
      www: player.id,
      play: player.id,
    });
  });

  it("is the account that signed in last at both, never the older one", async () => {
    const other = await newPlayer(API);

    holdOlder(player);
    await browser.signIn(SHARED, other);
    assert.deepEqual(await browser.accounts(), {
      www: other.id,
      play: other.id,
    });
  });

  it("is really signed out by signing out", async () => {
    holdOlder(player);
    await browser.signIn(SHARED, player);
    await browser.signOut(SHARED);
    assert.deepEqual(await browser.accounts(), NOBODY);
  });
});

describe("the installed phone app with the older cookie", () => {
  it("is answered as signed out, with no error, and signs in again", async () => {
    // As its Expo plugin sends it: every cookie it keeps, and its own origin.
    const phone = { ...newVisitor(), "expo-origin": "fluencyarcade://" };
    const older = player.client.cookie;
    const session = await ask(
      SHARED,
      { path: "/api/auth/get-session" },
      older,
      phone,
    );

    assert.equal(session.status, 200);
    assert.equal(session.body, "null");
    assert.equal(
      (await ask(SHARED, { path: "/api/duels" }, older, phone)).status,
      401,
    );

    const signedIn = await ask(
      SHARED,
      {
        method: "POST",
        path: "/api/auth/sign-in/email",
        body: { email: player.email, password: PASSWORD },
      },
      older,
      phone,
    );
    const kept = signedIn.cookies.map((line) => line.split(";", 1)[0] ?? "");

    assert.equal(signedIn.status, 200);
    // The plugin keeps a cookie only if its name starts and reads like Better Auth's.
    assert.ok(kept.some((c) => /^better-auth\..*session_token/.test(c)));
    assert.equal(
      (
        await ask(
          SHARED,
          { path: "/api/duels" },
          [older, ...kept].join("; "),
          phone,
        )
      ).status,
      200,
    );
  });
});
