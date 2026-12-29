/**
 * Unit tests for who an email may reach: everyone on the live site, only the
 * addresses on `EMAIL_ALLOW_LIST` from any copy of it. Nothing is sent: a
 * stand-in answers for Resend.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { beforeEach, it, mock } from "node:test";

import { sendResetEmail } from "./email.ts";

const LINK = "https://example.org/reset?token=secret";
const PLAYER = "player@example.com";
const TESTER = "tester@example.com";

const resend = mock.method(globalThis, "fetch", () =>
  Promise.resolve(Response.json({ id: "sent" })),
);
const log = mock.method(console, "warn", () => undefined);

beforeEach(() => {
  resend.mock.resetCalls();
  log.mock.resetCalls();
  process.env.VERCEL_ENV = "";
  process.env.LIVE_SITE = "";
  process.env.RESEND_API_KEY = "";
  delete process.env.EMAIL_ALLOW_LIST;
});

const send = (email: string) => sendResetEmail({ user: { email }, url: LINK });
const sent = () => resend.mock.callCount();
const logged = () =>
  log.mock.calls.map((call) => call.arguments.join(" ")).join("\n");

it("the live site emails everyone, whatever the list says", async () => {
  process.env.LIVE_SITE = "true";
  process.env.RESEND_API_KEY = "key";
  process.env.EMAIL_ALLOW_LIST = TESTER;
  await send(PLAYER);

  assert.equal(sent(), 1);
});

it("the live site without a key fails, naming neither the link nor the address", async () => {
  process.env.LIVE_SITE = "true";

  await assert.rejects(send(PLAYER), {
    message: "RESEND_API_KEY isn't set, so no reset email was sent.",
  });
});

it("a copy emails an address on its list, however it is written", async () => {
  process.env.RESEND_API_KEY = "key";
  process.env.EMAIL_ALLOW_LIST = `other@example.com, ${TESTER}`;
  await send("Tester@Example.com");

  assert.equal(sent(), 1);
});

it("a copy sends nothing to any other address, and logs neither it nor its link", async () => {
  process.env.RESEND_API_KEY = "key";
  process.env.EMAIL_ALLOW_LIST = TESTER;

  for (const email of [PLAYER, `x${TESTER}`, `${TESTER}.example`, ""]) {
    await send(email);
  }

  assert.equal(sent(), 0);
  assert.ok(!logged().includes("example.com"));
  assert.ok(!logged().includes(LINK));
  assert.match(logged(), /EMAIL_ALLOW_LIST/);
});

it("a copy with a key and no list, or an empty one, emails nobody", async () => {
  process.env.RESEND_API_KEY = "key";
  await send(PLAYER);
  process.env.EMAIL_ALLOW_LIST = "";
  await send(PLAYER);
  await send("");

  assert.equal(sent(), 0);
  assert.ok(!logged().includes(PLAYER));
});

it("a copy with a list and no key logs the link of an address on it only", async () => {
  process.env.EMAIL_ALLOW_LIST = TESTER;
  await send(PLAYER);
  assert.ok(!logged().includes(LINK));
  await send(TESTER);

  assert.ok(logged().includes(LINK));
  assert.equal(sent(), 0);
});

it("with neither, as in local development, every link is logged", async () => {
  await send(PLAYER);

  assert.ok(logged().includes(LINK));
  assert.equal(sent(), 0);
});
