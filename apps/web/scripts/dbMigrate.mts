/**
 * Applies the migrations in `drizzle/` to the database `.env.local` points at: the local
 * development database or the Neon dev project, never prod (README: Accounts). Agents may run it. In CI (the Migration test,
 * staging's deploy) it only runs against that run's own Neon branch (ADR 0014).
 *
 *   pnpm db:migrate
 */
import { localProxyEndpoint } from "@fluency-arcade/server/localProxy";
import nextEnv from "@next/env";

import { migrateLocal } from "./localDatabase.mts";
import {
  BAD_URL,
  ciRefusal,
  hostOf,
  migrate,
  migratingLine,
  migrationUrl,
} from "./migrate.mts";

const fail = (message: string): never => {
  console.error(`✗ ${message}`);
  process.exit(1);
};

// Development mode reads the same env files as `pnpm dev`, and never .env.production*.
nextEnv.loadEnvConfig(process.cwd(), true);

const url = migrationUrl(process.env);

if (!url) {
  fail(
    "DATABASE_URL is not set: copy .env.example to .env.local (README: Accounts).",
  );
}

const host = hostOf(url) ?? fail(`${BAD_URL}; nothing was migrated.`);
const refusal = ciRefusal(host, process.env);

if (refusal) {
  fail(refusal);
}

if (localProxyEndpoint(url)) {
  console.log(migratingLine("dev", host));

  try {
    await migrateLocal(url);
  } catch (error) {
    console.error(error);
    fail(
      "The migration failed. Run it again first: another worktree may have been migrating. If the database isn't running, start it with pnpm db:up; if a migration stopped halfway, pnpm db:reset:dev says how to start again.",
    );
  }

  console.log(
    "✓ Applied every migration newer than the last one this database had run",
  );
  process.exit(0);
}

process.exit(await migrate(url, process.env.CI ? "Neon branch" : "dev"));
