/**
 * An email account's whole life on the API, step by step as today's site
 * answers it, in a browser and in the phone app; and one account on both
 * servers (#1520). Google and Apple are followed only as far as their own
 * pages.
 *
 *   pnpm test:api
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { newEmail, newPlayer, PASSWORD, sessionToken } from "./players.mts";
import {
  type Answer,
  API,
  ask,
  Client,
  emailedLink,
  type Server,
  SITE,
} from "./servers.mts";

const NEW_PASSWORD = "another password for the checks";

/** Values made anew for each account or session, and the address each server saw the visitor at. */
const MADE_ANEW =
  /"(id|token|userId|accountId|username|createdAt|updatedAt|expiresAt|ipAddress)":"[^"]*"/g;

/** An answer without what differs between two accounts and two addresses. */
const seen = (server: Server, email: string, answer: Answer) => ({
  status: answer.status,
  type: answer.headers.get("content-type"),
  location: answer.headers.get("location")?.replaceAll(server.url, "<server>"),
  // The API names a cookie it empties twice where today's site names it once; a browser does the same with both.
  cookies: [
    ...new Set(
      answer.cookies.map((line) =>
        line.replace(/=[^;]+/, "=<value>").replace(/expires=[^;]+/i, ""),
      ),
    ),
  ].sort(),
  body: answer.body
    .replaceAll(email, "<email>")
    .replaceAll(server.url, "<server>")
    .replace(MADE_ANEW, '"$1":"<new>"'),
});

/** Every step of an account from sign-up to its deletion, and what `server` answered. */
async function accountLife(server: Server, app: boolean) {
  const email = newEmail();
  const steps: Record<string, ReturnType<typeof seen>> = {};
  const first = new Client(server, { app });
  const second = new Client(server, { app });
  const step = async (
    name: string,
    client: Client,
    method: string,
    path: string,
    body?: unknown,
  ) => {
    const answer = await client.send(method, path, body);

    steps[name] = seen(server, email, answer);

    return answer;
  };
  const signIn = { email, password: PASSWORD };
  const follow = (link: URL) => link.pathname + link.search;

  await step("sign up", first, "POST", "/api/auth/sign-up/email", {
    ...signIn,
    name: "Test Player",
    callbackURL: "/",
  });
  await step("sign in unconfirmed", first, "POST", "/api/auth/sign-in/email", {
    ...signIn,
  });

  const confirm = await emailedLink(server, "confirm", email);

  await step("confirm", first, "GET", follow(confirm));
  await step("session", first, "GET", "/api/auth/get-session");
  await step("has played", first, "GET", "/api/duels");
  await step("sign out", first, "POST", "/api/auth/sign-out", {});
  await step("session signed out", first, "GET", "/api/auth/get-session");
  await step("has played signed out", first, "GET", "/api/duels");
  await step("wrong password", first, "POST", "/api/auth/sign-in/email", {
    ...signIn,
    password: "not the password",
  });
  await step("sign up again", second, "POST", "/api/auth/sign-up/email", {
    ...signIn,
    name: "Someone Else",
  });
  await emailedLink(server, "existing", email);
  await step("forgot", second, "POST", "/api/auth/request-password-reset", {
    email,
    redirectTo: "/?reset=1",
  });

  const reset = await emailedLink(server, "reset", email);
  const opened = await second.send("GET", follow(reset));
  const token = new URL(
    opened.headers.get("location") ?? "",
    server.url,
  ).searchParams.get("token");

  assert.ok(token, "the reset link carries its token on");
  await step("reset", second, "POST", "/api/auth/reset-password", {
    newPassword: NEW_PASSWORD,
    token,
  });
  // A new visitor each: a production build lets one address try to sign in three times in ten seconds.
  await step(
    "old password",
    new Client(server, { app }),
    "POST",
    "/api/auth/sign-in/email",
    signIn,
  );
  await step("new password", second, "POST", "/api/auth/sign-in/email", {
    email,
    password: NEW_PASSWORD,
  });
  await step("accounts", second, "GET", "/api/auth/list-accounts");
  await step("delete refused", second, "POST", "/api/auth/delete-user", {
    password: "not the password",
  });
  await step("delete", second, "POST", "/api/auth/delete-user", {
    password: NEW_PASSWORD,
  });
  await step("session deleted", second, "GET", "/api/auth/get-session");
  await step(
    "sign in deleted",
    new Client(server, { app }),
    "POST",
    "/api/auth/sign-in/email",
    { email, password: NEW_PASSWORD },
  );

  return steps;
}

for (const [where, app] of [
  ["in a browser", false],
  ["in the phone app", true],
] as const) {
  describe(`an email account ${where}`, () => {
    it("lives on the API as it does on today's site", async () => {
      const [api, site] = await Promise.all([
        accountLife(API, app),
        accountLife(SITE, app),
      ]);

      assert.deepEqual(api, site);
      assert.deepEqual(
        Object.fromEntries(
          Object.entries(api).map(([name, { status }]) => [name, status]),
        ),
        {
          "sign up": 200,
          "sign in unconfirmed": 403,
          confirm: 302,
          session: 200,
          "has played": 200,
          "sign out": 200,
          "session signed out": 200,
          "has played signed out": 401,
          "wrong password": 401,
          "sign up again": 200,
          forgot: 200,
          reset: 200,
          "old password": 401,
          "new password": 200,
          accounts: 200,
          "delete refused": 400,
          delete: 200,
          "session deleted": 200,
          "sign in deleted": 401,
        },
      );
    });
  });
}

describe("one account on both servers", () => {
  for (const [made, other] of [
    [SITE, API],
    [API, SITE],
  ] as const) {
    it(`made on ${made.name}, signs in on ${other.name} with its password and keeps its session`, async () => {
      const { id, email, token } = await newPlayer(made);
      const there = new Client(other);
      const signedIn = await there.send("POST", "/api/auth/sign-in/email", {
        email,
        password: PASSWORD,
      });

      assert.equal(signedIn.status, 200);

      for (const cookie of [token, sessionToken(there)]) {
        const { body } = await ask(
          other,
          { path: "/api/auth/get-session" },
          cookie,
        );
        const session = JSON.parse(body) as { user: { id: string } } | null;

        assert.equal(session?.user.id, id);
      }
    });
  }
});

describe("signing in with a provider", () => {
  /** The provider's page `server` sends a player to, without what is made anew for each try. */
  async function page(server: Server, provider: string) {
    const { status, body } = await new Client(server).send(
      "POST",
      "/api/auth/sign-in/social",
      { provider, callbackURL: "/" },
    );
    const url = new URL((JSON.parse(body) as { url: string }).url);

    for (const name of ["state", "code_challenge", "nonce"]) {
      if (url.searchParams.has(name)) {
        url.searchParams.set(name, "made anew");
      }
    }

    return {
      status,
      url: decodeURIComponent(url.href).replaceAll(server.url, "<server>"),
    };
  }

  for (const provider of ["google", "apple"]) {
    it(`${provider} opens the same page, which returns to the server asked`, async () => {
      const api = await page(API, provider);

      assert.deepEqual(api, await page(SITE, provider));
      assert.equal(api.status, 200);
      assert.match(
        api.url,
        new RegExp(`<server>/api/auth/callback/${provider}`),
      );
    });
  }
});
