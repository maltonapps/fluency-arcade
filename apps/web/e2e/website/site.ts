import * as schema from "@fluency-arcade/server/schema";
import { type Browser, type BrowserContext, expect } from "@playwright/test";
import { eq } from "drizzle-orm";

import { seedHistory, WORDS, wrong } from "../fixtures/history";
import { givePremium } from "../fixtures/premium";
import { signInNewPlayer, testDb } from "../fixtures/signedIn";

/** `PLAY_URL` in the website's `test` settings. */
export const GAME_APP = "https://play.fluencyarcade.com";

/** Names the address `serveFailingApi.mts` answers 500 for. */
const FAIL_COOKIE = "better-auth.session_e2e_fail";

/** Makes the website's reads of `address` fail, until the function it gives back is called. */
export async function failRead(
  context: BrowserContext,
  baseURL: string | undefined,
  address: string,
) {
  await context.addCookies([
    {
      name: FAIL_COOKIE,
      value: encodeURIComponent(new URL(address, baseURL).pathname),
      url: baseURL,
    },
  ]);

  return () => context.clearCookies({ name: FAIL_COOKIE });
}

/** Two players, each missing a word of their own, ask for a page at once, five times: each answer names its own player and word, never the other's. */
export async function expectOwnPages(
  browser: Browser,
  baseURL = "",
  pathOf: (word: { id: string }) => string,
) {
  // Long words, so neither is part of another word.
  const missed = [...WORDS]
    .sort((a, b) => b.target.length - a.target.length)
    .slice(0, 2);
  const players = await Promise.all(
    missed.map(async (word, n) => {
      const context = await browser.newContext({ baseURL });
      const { id } = await signInNewPlayer(context, baseURL);
      const name = `Player ${["One", "Two"][n]}`;

      await testDb
        .update(schema.user)
        .set({ name })
        .where(eq(schema.user.id, id));
      await givePremium(id);
      await seedHistory(
        id,
        [4, 3, 2, 1].map((daysAgo) => ({ daysAgo, rounds: [wrong(word)] })),
      );

      return { context, path: pathOf(word), own: [name, word.target] };
    }),
  );
  const answers = await Promise.all(
    Array.from({ length: 5 }).flatMap(() =>
      players.map(async ({ context, path, own }) => {
        const answer = await context.request.get(path);

        return { own, html: await answer.text() };
      }),
    ),
  );

  for (const { own, html } of answers) {
    for (const mark of players.flatMap((p) => p.own)) {
      expect(html.includes(mark), mark).toBe(own.includes(mark));
    }
  }

  await Promise.all(players.map(({ context }) => context.close()));
}
