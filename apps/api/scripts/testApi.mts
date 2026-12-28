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

/** Runs the bundle a deploy would upload, as it is. Wrangler gives a Worker its settings from a file. */
function startApi(url: string, log: string, settings: Record<string, string>) {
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
      `--port=${new URL(url).port}`,
      "--inspector-port=0",
      `--env-file=${file}`,
      "--show-interactive-dev-session=false",
    ],
    { log },
  );
}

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
  const refusing = startApi(NO_SECRET_URL, NO_SECRET_LOG, {
    ...SETTINGS,
    BETTER_AUTH_SECRET: "",
  });
  const site = startSite();

  await Promise.all([
    started(api, API_URL, API_LOG),
    started(refusing, NO_SECRET_URL, NO_SECRET_LOG),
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
      SITE_URL,
      SITE_LOG,
      BETTER_AUTH_SECRET: SETTINGS.BETTER_AUTH_SECRET,
    },
  );
}

for (const url of [API_URL, NO_SECRET_URL, SITE_URL]) {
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
