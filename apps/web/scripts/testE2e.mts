/**
 * The browser tests (ADR 0021): starts the throwaway database in Docker (`e2e/compose.yml`),
 * applies the migrations in `drizzle/` to it, runs Playwright against a production build that uses
 * it, and removes the database again, even when a test fails. Never reaches Neon's cloud or prod.
 * Arguments go to Playwright.
 *
 *   pnpm test:e2e
 *   pnpm test:e2e --project=desktop e2e/daily.spec.ts
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";

import { TEST_DATABASE_URL } from "@fluency-arcade/server/localProxy";

import { compose, migrateLocal, waitForDatabase } from "./localDatabase.mts";

const ROOT = join(import.meta.dirname, "..");
const COMPOSE_FILE = "e2e/compose.yml";

const run = (command: string, args: string[]) =>
  spawnSync(command, args, { stdio: "inherit", cwd: ROOT }).status ?? 1;

if (compose(COMPOSE_FILE, ["up", "--detach", "--wait"]) !== 0) {
  console.error("✗ The test database didn't start: is Docker running?");
  process.exit(1);
}

let code = 1;

try {
  await waitForDatabase(TEST_DATABASE_URL);
  await migrateLocal(TEST_DATABASE_URL);
  console.log("Migrated the test database");
  code = run("pnpm", ["exec", "playwright", "test", ...process.argv.slice(2)]);
} finally {
  compose(COMPOSE_FILE, ["down", "--volumes"]);
}

process.exit(code);
