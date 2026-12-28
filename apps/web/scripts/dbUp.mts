/**
 * Starts the development database in Docker (`compose.yml`) and returns once it answers. Does
 * nothing when it is already up. `pnpm db:down` stops it and keeps its data.
 *
 *   pnpm db:up
 */
import { spawnSync } from "node:child_process";

import { DEV_DATABASE_URL } from "@fluency-arcade/server/localProxy";

import { compose, waitForDatabase } from "./localDatabase.mts";
import { hostOf } from "./migrate.mts";

const fail = (message: string): never => {
  console.error(`✗ ${message}`);
  process.exit(1);
};

if (spawnSync("docker", ["info"], { stdio: "ignore" }).status !== 0) {
  fail("Docker isn't running: start it, then run pnpm db:up again.");
}

if (compose("compose.yml", ["up", "--detach", "--wait"]) !== 0) {
  fail("The development database didn't start; Docker's message is above.");
}

try {
  await waitForDatabase(DEV_DATABASE_URL);
} catch (error) {
  console.error(error);
  fail(
    "The development database started but doesn't answer. Something else may be using port 4445 (lsof -nP -iTCP:4445): stop it, then run pnpm db:down and pnpm db:up.",
  );
}

console.log(`✓ The development database is up at ${hostOf(DEV_DATABASE_URL)}`);
