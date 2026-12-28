/**
 * Unit tests for what an error report sends (#1521, ADR 0020). Every free
 * text in the reports here holds something private, and each is compared
 * whole, so a field added to the list fails them.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { DrizzleQueryError } from "drizzle-orm/errors";

import { privateReport } from "./privateReport.ts";

const NAME = "Pat Smith";
const EMAIL = "player@example.invalid";
const LINK = "https://site.example/?token=a-private-token";
const QUERY = 'insert into "user" ("name", "email") values ($1, $2)';

const OURS = {
  file: /^app:\/\/\/server\/\w+\.js$/,
  addressWords: new Set(["api", "auth", "packs", "words", "stats"]),
};

const databaseError = Object.assign(
  new Error(`Key (email)=(${EMAIL}) already exists.`),
  {
    code: "23505",
    table: "user",
    constraint: "user_email_unique",
    detail: `Key (email)=(${EMAIL}) already exists.`,
    where: LINK,
  },
);

/** The error a failed insert throws, with the database's own as its cause. */
const failedInsert = new DrizzleQueryError(QUERY, [NAME, EMAIL], databaseError);

const ourFrame = {
  filename: "app:///server/routes.js",
  function: "Object.create",
  lineno: 12,
  colno: 340,
  in_app: true,
};

/** A line of our bundle, with private text in every field that isn't sent, and lines that aren't ours. */
const frames = () => [
  {
    ...ourFrame,
    module: NAME,
    abs_path: LINK,
    context_line: EMAIL,
    pre_context: [NAME],
    post_context: [LINK],
    vars: { email: EMAIL },
  },
  { filename: "node:internal/process/task_queues", function: "run", lineno: 1 },
  { filename: `Smith,${EMAIL},false,2026-12-28T20`, function: "?", lineno: 33 },
  { filename: `app:///server/${EMAIL}.js`, function: NAME, lineno: 1 },
];

/** A report as Sentry makes it, with something private in every part that could hold it. */
const full = () => ({
  type: undefined,
  event_id: "e1",
  timestamp: 1,
  platform: "node",
  level: "error" as const,
  environment: "production",
  release: "r1",
  sdk: { name: "sentry.javascript", version: "11.23.0" },
  message: `Email to ${EMAIL} refused`,
  logentry: { message: LINK, params: [EMAIL] },
  logger: NAME,
  server_name: NAME,
  dist: NAME,
  fingerprint: [EMAIL],
  modules: { [NAME]: "1" },
  transaction: "GET /api/packs/ko-en/words/a-private-token/stats",
  user: { id: "account-1", email: EMAIL, username: NAME, ip_address: "::1" },
  request: {
    url: LINK,
    data: EMAIL,
    query_string: "token=a-private-token",
    headers: { referer: LINK },
    cookies: { session: "a-private-token" },
  },
  extra: { arguments: [EMAIL, failedInsert.message] },
  breadcrumbs: [{ message: `Email not sent: ${LINK}` }],
  tags: { player: NAME },
  contexts: {
    culture: { timezone: "Asia/Seoul" },
    player: { name: NAME },
    trace: { trace_id: "t1", span_id: "s1", data: { url: LINK } },
  },
  debug_meta: {
    images: [
      {
        type: "sourcemap" as const,
        code_file: ourFrame.filename,
        debug_id: "d",
      },
      { type: "sourcemap" as const, code_file: EMAIL, debug_id: "d2" },
    ],
  },
  exception: {
    values: [
      {
        type: "NeonDbError",
        value: databaseError.message,
        module: NAME,
        mechanism: {
          type: "auto.core.capture_console",
          handled: true,
          source: "cause",
          exception_id: 1,
          parent_id: 0,
          data: { email: EMAIL },
        },
        stacktrace: { frames: frames() },
      },
      {
        type: "Error",
        value: failedInsert.message,
        stacktrace: { frames: frames() },
      },
    ],
  },
});

describe("an error report", () => {
  it("holds the chosen facts and nothing else", () => {
    assert.deepEqual(
      privateReport(full(), { originalException: failedInsert }, OURS),
      {
        type: undefined,
        event_id: "e1",
        timestamp: 1,
        platform: "node",
        level: "error",
        environment: "production",
        release: "r1",
        sdk: { name: "sentry.javascript", version: "11.23.0" },
        transaction: "GET /api/packs/*/words/*/stats",
        user: { id: "account-1" },
        tags: {
          code: "23505",
          table: "user",
          constraint: "user_email_unique",
        },
        contexts: {
          trace: { trace_id: "t1", span_id: "s1" },
          query: { text: QUERY },
        },
        debug_meta: {
          images: [
            { type: "sourcemap", code_file: ourFrame.filename, debug_id: "d" },
          ],
        },
        exception: {
          values: [
            {
              type: "NeonDbError",
              mechanism: {
                type: "auto.core.capture_console",
                handled: true,
                source: "cause",
                exception_id: 1,
                parent_id: 0,
              },
              stacktrace: { frames: [ourFrame] },
            },
            { type: "Error", stacktrace: { frames: [ourFrame] } },
          ],
        },
      },
    );
  });

  it("of a logged text says only that something was logged, and where", () => {
    const { exception, tags, contexts, user } = privateReport(
      {
        ...full(),
        user: {},
        exception: {
          values: [
            {
              value: `Invalid redirectURL: ${LINK}`,
              stacktrace: { frames: frames() },
            },
          ],
        },
      },
      { originalException: `Invalid redirectURL: ${LINK}` },
      OURS,
    );

    assert.deepEqual(exception, {
      values: [{ type: "LoggedError", stacktrace: { frames: [ourFrame] } }],
    });
    assert.deepEqual(tags, {});
    assert.deepEqual(contexts, { trace: { trace_id: "t1", span_id: "s1" } });
    assert.equal(user, undefined);
  });

  it("takes no type that reads as text, and no stack line that stands in the error's text", () => {
    const { exception } = privateReport(
      {
        ...full(),
        exception: {
          values: [
            {
              type: EMAIL,
              value: `for ${NAME} (server/routes.js:7:9)`,
              stacktrace: {
                frames: [
                  { ...ourFrame, function: NAME, lineno: 7, colno: 9 },
                  ourFrame,
                ],
              },
            },
          ],
        },
      },
      {},
      OURS,
    );

    assert.deepEqual(exception, {
      values: [{ type: "Error", stacktrace: { frames: [ourFrame] } }],
    });
  });

  it("takes no code, table or constraint that reads as text", () => {
    const error = Object.assign(new Error(), {
      code: `refused ${EMAIL}`,
      table: LINK,
      constraint: 7,
    });

    assert.deepEqual(
      privateReport(full(), { originalException: error }, OURS).tags,
      {},
    );
  });

  it("names a route only by our own words", () => {
    const named = (transaction?: string) =>
      privateReport({ ...full(), transaction }, {}, OURS).transaction;

    assert.equal(named("POST /api/auth/*"), "POST /api/auth/*");
    assert.equal(
      named("GET /api/auth/reset-password/a-private-token"),
      "GET /api/auth/*/*",
    );
    assert.equal(named("GET /"), "GET /");
    assert.equal(named(`GET /api?email=${EMAIL}`), "GET /*");
    assert.equal(named(`for ${EMAIL}`), undefined);
    assert.equal(named(), undefined);
  });
});
