/**
 * Shared by the scripts that run a local database (`packages/server/src/localProxy.ts`): `pnpm db:up`,
 * `pnpm db:migrate` on a local URL, `pnpm test:e2e` and `pnpm test:api`.
 */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { routeToLocalProxy } from "@fluency-arcade/server/localProxy";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

const ROOT = join(import.meta.dirname, "..");

/** How long the proxy may take to answer after its container starts. */
const PROXY_WAIT_MS = 30_000;

/** Runs `docker compose` on a compose file under `apps/web`, and returns its exit code. */
export const compose = (file: string, args: string[]) =>
  spawnSync("docker", ["compose", "-f", join(ROOT, file), ...args], {
    stdio: "inherit",
  }).status ?? 1;

/** Waits until the local database at `url` answers through its proxy, which starts after Postgres. */
export async function waitForDatabase(url: string) {
  routeToLocalProxy(url);
  const sql = neon(url);
  const giveUpAt = Date.now() + PROXY_WAIT_MS;

  for (;;) {
    try {
      await sql`SELECT 1`;

      return;
    } catch (error) {
      if (Date.now() > giveUpAt) {
        throw error;
      }

      await sleep(500);
    }
  }
}

/**
 * Applies the pending migrations in `drizzle/` to the local database at `url`, over HTTP:
 * drizzle-kit and the migration lock connect over WebSockets to Neon's address, which the local
 * proxy isn't at. HTTP has no session, so there is no lock, and a migration that fails halfway
 * stays half applied (`pnpm db:reset:dev` says how to start again).
 */
export async function migrateLocal(url: string) {
  routeToLocalProxy(url);
  await migrate(drizzle(neon(url)), {
    migrationsFolder: join(ROOT, "drizzle"),
  });
}
