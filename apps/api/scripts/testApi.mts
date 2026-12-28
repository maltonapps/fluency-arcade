/**
 * The API's checks (#1520): starts the browser tests' throwaway database in
 * Docker (ADR 0021), applies the migrations to it, runs the Worker in
 * Cloudflare's local runtime and today's site's production build on it, asks
 * both (`tests/`), and removes the database again, even when a check fails.
 * Never reaches Neon's cloud, prod or a Cloudflare account.
 *
 *   pnpm test:api
 *   pnpm test:api tests/saves.test.mts
 */
import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { mkdtempSync, openSync, readFileSync, writeFileSync } from "node:fs";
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

/** Starts a server in a process group of its own, as each starts others that must stop with it. */
function serve(
  cwd: string,
  args: string[],
  { log, env }: { log: string; env: NodeJS.Dict<string> },
) {
  const output = openSync(log, "a");

  return spawn("pnpm", ["exec", ...args], {
    cwd,
    env: { ...process.env, ...env },
    stdio: ["ignore", output, output],
    detached: true,
  });
}

function stop(server: ChildProcess) {
  if (server.pid && server.exitCode === null) {
    process.kill(-server.pid);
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

function startApi() {
  // A file, as `wrangler dev` gives a Worker its settings from one and not from its own environment.
  const settings = join(logs, "api.env");

  writeFileSync(
    settings,
    Object.entries({ ...SETTINGS, BETTER_AUTH_URL: API_URL })
      .map(([name, value]) => `${name}="${value}"\n`)
      .join(""),
  );

  return serve(
    ROOT,
    [
      "wrangler",
      "dev",
      `--port=${new URL(API_URL).port}`,
      "--inspector-port=0",
      `--env-file=${settings}`,
      "--show-interactive-dev-session=false",
    ],
    { log: API_LOG, env: {} },
  );
}

const startSite = () =>
  serve(WEB, ["next", "start", `--port=${new URL(SITE_URL).port}`], {
    log: SITE_LOG,
    env: { ...SETTINGS, BETTER_AUTH_URL: SITE_URL },
  });

const run = (command: string, args: string[], cwd: string, env = {}) =>
  spawnSync(command, args, {
    stdio: "inherit",
    cwd,
    env: { ...process.env, ...env },
  }).status ?? 1;

async function check() {
  await waitForDatabase(TEST_DATABASE_URL);
  await migrateLocal(TEST_DATABASE_URL);

  if (run("pnpm", ["exec", "next", "build"], WEB, SETTINGS) !== 0) {
    return 1;
  }

  const api = startApi();
  const site = startSite();

  try {
    await Promise.all([
      started(api, API_URL, API_LOG),
      started(site, SITE_URL, SITE_LOG),
    ]);

    const files = process.argv.slice(2);

    return run(
      "node",
      ["--test", ...(files.length ? files : ["tests/*.test.mts"])],
      ROOT,
      { API_URL, API_LOG, SITE_URL, SITE_LOG },
    );
  } finally {
    stop(api);
    stop(site);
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
  compose(COMPOSE_FILE, ["down", "--volumes"]);
}

if (code !== 0) {
  console.error(`The servers' output is in ${logs}`);
}

process.exit(code);
