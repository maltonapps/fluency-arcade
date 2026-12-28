/** Test players, made through the servers' own sign-up, and the games they play. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import type { DuelRecord } from "@fluency-arcade/core/features/duel/duelSchema";
import { duelsAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { askableWords, loadPack } from "@fluency-arcade/core/packs/index";

import { Client, emailedLink, type Server } from "./servers.mts";

export const PACK_ID = "ko-en";
export const PASSWORD = "a password for the checks";

const words = askableWords(await loadPack(PACK_ID));

export const newEmail = () => `api-${randomUUID()}@example.invalid`;

export type Player = {
  id: string;
  email: string;
  client: Client;
  /** The session alone, as a client sends it once its 5 minute copy of the account has run out. */
  token: string;
};

/** The one cookie that is the session, out of a client's. */
export function sessionToken(client: Client) {
  const name = "better-auth.session_token";

  return `${name}=${client.jar.get(name) ?? ""}`;
}

/** Signs up on `server`, opens the emailed link and is signed in. */
export async function newPlayer(server: Server): Promise<Player> {
  const client = new Client(server);
  const email = newEmail();
  const signUp = await client.send("POST", "/api/auth/sign-up/email", {
    name: "Test Player",
    email,
    password: PASSWORD,
  });

  assert.equal(signUp.status, 200, signUp.body);

  const link = await emailedLink(server, "confirm", email);

  await client.send("GET", link.pathname + link.search);

  const { user } = JSON.parse(signUp.body) as { user: { id: string } };

  return { id: user.id, email, client, token: sessionToken(client) };
}

/**
 * A finished Word Strike duel of `rounds` rounds, as an app sends it, walking
 * through the pack from word `from`: two right answers, a miss and a timeout,
 * over and over.
 */
export function wordStrike({
  rounds,
  from = 0,
  agoMs = null,
}: {
  rounds: number;
  from?: number;
  agoMs?: number | null;
}): DuelRecord {
  const list = Array.from({ length: rounds }, (_, i) => {
    const word = words[(from + i) % words.length];

    assert.ok(word);

    const outcome = (["correct", "correct", "wrong", "timeout"] as const)[
      i % 4
    ];

    assert.ok(outcome);

    return {
      itemId: word.id,
      promptId: word.id,
      promptKind: "toTarget" as const,
      outcome,
      given: { correct: word.target, wrong: "틀림", timeout: null }[outcome],
      answerMs: outcome === "timeout" ? null : 1_000 + ((i * 37) % 4_000),
      stage: 1,
      atMs: i * 6_000,
    };
  });

  return {
    id: randomUUID(),
    packId: PACK_ID,
    minigameId: "word-strike",
    direction: "toTarget",
    mode: "solo",
    score: rounds * 50,
    stageReached: 1,
    durationMs: rounds * 6_000,
    agoMs,
    rounds: list,
  };
}

/** Sends a finished duel, and says it was taken. */
export async function play(client: Client, duel: DuelRecord) {
  const { status } = await client.send("POST", duelsAddress(), duel);

  assert.equal(status, 204);
}
