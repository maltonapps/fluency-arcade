/**
 * The API's checks (#1520): starts the browser tests' throwaway database in
 * Docker (ADR 0021), applies the migrations to it, runs the built Worker in
 * Cloudflare's local runtime and today's site's production build on it, asks
 * both (`tests/`), and removes the database again, even when a check fails.
 * Never reaches Neon's cloud, prod or a Cloudflare account.
 *
 *   pnpm test:api
 *   pnpm test:api tests/saves.test.mts
 */
import { type ChildProcess, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, openSync, readFileSync, writeFileSync } from "node:fs";
import { connect } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { TEST_DATABASE_URL } from "@fluency-arcade/server/localProxy";

import {
  compose,
  migrateLocal,
  waitForDatabase,
} from "../../web/scripts/localDatabase.mts";

const ROOT = join(import.meta.dirname, "..");
const WEB = join(ROOT, "../web");
const COMPOSE_FILE = "e2e/compose.yml";
const API_URL = "http://localhost:8788";
const SITE_URL = "http://localhost:3389";
/** A second Worker, given no sign-in secret. */
const NO_SECRET_URL = "http://localhost:8790";
/** A third, set up as the live one will be: one sign-in for the sites under a parent domain. Its other settings lead to the stand-ins. */
const SHARED_URL = "http://www.localtest.me:8791";
const SHARED_PLAY_URL = "http://play.localtest.me:8791";
/** A fourth, whose every question to the database fails. */
const FAILING_URL = "http://localhost:8792";
/** The website's Worker, as far as reading the API goes (`tests/website`). */
const WEBSITE_URL = "http://localhost:8793";
/** Where a check stands in for Sentry and Resend (`tests/afterAnswer.test.mts`). */
const STAND_INS_URL = "http://localhost:8794";

/** How long a server may take to answer once it is started. */
const START_WAIT_MS = 60_000;

/** Both servers' settings: placeholders, none of them a secret. The same secret, so a session holds on both. */
const SETTINGS = {
  DATABASE_URL: TEST_DATABASE_URL,
  BETTER_AUTH_SECRET: "api-checks-placeholder-not-a-secret-0123456789",
  GOOGLE_CLIENT_ID: "api-checks-google",
  GOOGLE_CLIENT_SECRET: "placeholder",
  APPLE_CLIENT_ID: "api-checks-apple",
  APPLE_CLIENT_SECRET: "placeholder",
  // Set and empty, so no key in an env file can send real email: each link is logged instead.
  RESEND_API_KEY: "",
};

const logs = mkdtempSync(join(tmpdir(), "api-checks-"));
const API_LOG = join(logs, "api.log");
const SITE_LOG = join(logs, "site.log");
const NO_SECRET_LOG = join(logs, "no-secret.log");
const SHARED_LOG = join(logs, "shared.log");
const FAILING_LOG = join(logs, "failing.log");
const WEBSITE_LOG = join(logs, "website.log");
/** Where the Workers find each other: their own place, so another worktree's never answer. */
const WORKERS = { WRANGLER_REGISTRY_PATH: join(logs, "workers") };

const SENTRY_DSN = `${STAND_INS_URL.replace("//", "//checks@")}/1`;

const running = new Set<ChildProcess>();

/** Starts a command in a process group of its own, as it may start others that must stop with it. */
function start(
  cwd: string,
  args: string[],
  { log, env }: { log?: string; env?: NodeJS.Dict<string> } = {},
) {
  const output = log ? openSync(log, "a") : "inherit";
  const child = spawn("pnpm", ["exec", ...args], {
    cwd,
    env: { ...process.env, ...env },
    stdio: ["ignore", output, output],
    detached: true,
  });

  running.add(child);
  child.once("exit", () => running.delete(child));

  return child;
}

/** Runs a command to its end, and returns its exit code. */
async function run(cwd: string, args: string[], env: NodeJS.Dict<string> = {}) {
  const [code] = (await once(start(cwd, args, { env }), "exit")) as unknown[];

  return typeof code === "number" ? code : 1;
}

/** Stops whatever still runs, and removes the database. */
function cleanUp() {
  for (const { pid } of running) {
    if (pid) {
      process.kill(-pid);
    }
  }

  running.clear();
  compose(COMPOSE_FILE, ["down", "--volumes"]);
}

// Each command is in a group of its own, so Ctrl-C reaches only this script.
for (const [signal, code] of [
  ["SIGINT", 130],
  ["SIGTERM", 143],
] as const) {
  process.once(signal, () => {
    cleanUp();
    process.exit(code);
  });
}

/** Whether something already listens at `url`: it would answer the checks in place of the server they mean. */
async function isTaken(url: string) {
  const socket = connect(Number(new URL(url).port), "localhost");

  try {
    await once(socket, "connect");

    return true;
  } catch {
    // Refused: the port is free.
    return false;
  } finally {
    socket.destroy();
  }
}

/** Waits until the server at `url` answers. */
async function started(server: ChildProcess, url: string, log: string) {
  const giveUpAt = Date.now() + START_WAIT_MS;

  for (;;) {
    try {
      await fetch(`${url}/api/duels`);

      return;
    } catch (error) {
      if (server.exitCode !== null || Date.now() > giveUpAt) {
        console.error(readFileSync(log, "utf8"));
        throw error;
      }

      await sleep(250);
    }
  }
}

/** Each Worker's local state, its limits' counts included, in a place of its own: two that start at once on one lock each other out. */
const persistTo = (name: string) => `--persist-to=${join(logs, "state", name)}`;

const portOf = (url: string) => `--port=${new URL(url).port}`;

/** Runs the bundle a deploy would upload, as it is. Wrangler gives a Worker its settings from a file. Only the first has the name the website looks for. */
function startApi(
  url: string,
  log: string,
  settings: Record<string, string>,
  name = "fluency-arcade-api",
) {
  const file = `${log}.env`;

  writeFileSync(
    file,
    Object.entries({ ...settings, BETTER_AUTH_URL: url })
      .map(([name, value]) => `${name}="${value}"\n`)
      .join(""),
  );

  return start(
    ROOT,
    [
      "wrangler",
      "dev",
      "dist/index.js",
      "--no-bundle",
      `--name=${name}`,
      portOf(url),
      persistTo(name),
      "--inspector-port=0",
      `--env-file=${file}`,
      "--show-interactive-dev-session=false",
    ],
    { log, env: WORKERS },
  );
}

const startWebsite = () =>
  start(
    ROOT,
    [
      "wrangler",
      "dev",
      "--config=tests/website/wrangler.jsonc",
      portOf(WEBSITE_URL),
      persistTo("website"),
      "--inspector-port=0",
      "--show-interactive-dev-session=false",
    ],
    { log: WEBSITE_LOG, env: WORKERS },
  );

const startSite = () =>
  start(WEB, ["next", "start", `--port=${new URL(SITE_URL).port}`], {
    log: SITE_LOG,
    env: { ...SETTINGS, BETTER_AUTH_URL: SITE_URL },
  });

async function check() {
  await waitForDatabase(TEST_DATABASE_URL);
  await migrateLocal(TEST_DATABASE_URL);

  if ((await run(WEB, ["next", "build"], SETTINGS)) !== 0) {
    return 1;
  }

  if ((await run(ROOT, ["pnpm", "build"])) !== 0) {
    return 1;
  }

  const api = startApi(API_URL, API_LOG, SETTINGS);
  const refusing = startApi(
    NO_SECRET_URL,
    NO_SECRET_LOG,
    { ...SETTINGS, BETTER_AUTH_SECRET: "" },
    "no-secret",
  );
  const shared = startApi(
    SHARED_URL,
    SHARED_LOG,
    {
      ...SETTINGS,
      AUTH_COOKIE_DOMAIN: "localtest.me",
      BETTER_AUTH_TRUSTED_ORIGINS: SHARED_PLAY_URL,
      // A copy of the site emails nobody off its list (`packages/server/src/email.ts`).
      LIVE_SITE: "true",
      RESEND_API_KEY: "placeholder",
      RESEND_BASE_URL: STAND_INS_URL,
      SENTRY_DSN,
    },
    "shared",
  );
  const failing = startApi(
    FAILING_URL,
    FAILING_LOG,
    {
      ...SETTINGS,
      DATABASE_URL: TEST_DATABASE_URL.replace(/main$/, "none"),
      SENTRY_DSN,
    },
    "failing",
  );
  const website = startWebsite();
  const site = startSite();

  await Promise.all([
    started(api, API_URL, API_LOG),
    started(refusing, NO_SECRET_URL, NO_SECRET_LOG),
    started(shared, SHARED_URL, SHARED_LOG),
    started(failing, FAILING_URL, FAILING_LOG),
    started(website, WEBSITE_URL, WEBSITE_LOG),
    started(site, SITE_URL, SITE_LOG),
  ]);

  const files = process.argv.slice(2);

  return run(
    ROOT,
    ["node", "--test", ...(files.length ? files : ["tests/*.test.mts"])],
    {
      API_URL,
      API_LOG,
      NO_SECRET_URL,
      NO_SECRET_LOG,
      SHARED_URL,
      SHARED_PLAY_URL,
      SHARED_LOG,
      FAILING_URL,
      FAILING_LOG,
      WEBSITE_URL,
      WEBSITE_LOG,
      STAND_INS_URL,
      SITE_URL,
      SITE_LOG,
      BETTER_AUTH_SECRET: SETTINGS.BETTER_AUTH_SECRET,
    },
  );
}

for (const url of [
  API_URL,
  NO_SECRET_URL,
  SHARED_URL,
  FAILING_URL,
  WEBSITE_URL,
  STAND_INS_URL,
  SITE_URL,
]) {
  if (await isTaken(url)) {
    console.error(`✗ Something already runs at ${url}: stop it first.`);
    process.exit(1);
  }
}

if (compose(COMPOSE_FILE, ["up", "--detach", "--wait"]) !== 0) {
  console.error("✗ The test database didn't start: is Docker running?");
  process.exit(1);
}

let code = 1;

try {
  code = await check();
} finally {
  cleanUp();
}

if (code !== 0) {
  console.error(`The servers' output is in ${logs}`);
}

process.exit(code);
