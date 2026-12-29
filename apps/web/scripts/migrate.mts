/**
 * Shared by `pnpm db:migrate` (dev, and in CI the Migration test's throwaway branch and staging's), the deploy-time
 * migration in `pnpm build`, and `pnpm db:migrate:prod`: says which database a run reaches, holds
 * the migration lock, lists the pending migrations and applies them with drizzle-kit (ADR 0014).
 */
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { Client } from "@neondatabase/serverless";
import { z } from "zod";

const ROOT = join(import.meta.dirname, "..");
// Called directly, not through `pnpm exec`, which ignores Ctrl+C and would keep db:migrate:prod waiting.
const DRIZZLE_KIT = join(ROOT, "node_modules", ".bin", "drizzle-kit");

/**
 * The Postgres advisory lock every migration run holds, so two overlapping production builds (or a
 * build and db:migrate:prod) migrate one after the other. Any fixed number works; this one is ours.
 */
const MIGRATION_LOCK = 680_221_968;
/** How long a run waits for another run's lock before failing, so a stuck lock fails the build instead of hanging it. */
const LOCK_TIMEOUT = "10min";

/** The URL migrations use: the direct (unpooled) connection when Neon provides one. */
export const migrationUrl = (env: NodeJS.Dict<string>) =>
  env.DATABASE_URL_UNPOOLED || env.DATABASE_URL || "";

/** The host part of a Postgres URL, the one thing that tells the dev database from prod; null if it isn't a URL. */
export function hostOf(url: string) {
  return URL.canParse(url) ? new URL(url).host : null;
}

export const BAD_URL = "the database URL isn't a valid postgresql:// URL";

/**
 * Which database a run reaches, as its log names it: `pnpm db:migrate` reaches dev or (in CI) a
 * Neon branch, the production build and `pnpm db:migrate:prod` reach prod.
 */
export type MigrationLabel =
  "dev" | "Neon branch" | "production" | "PRODUCTION";

/**
 * Dev and Neon-branch runs name the host, so a worker can check it reached the dev database;
 * production runs don't, since on Vercel the host is part of a sensitive env value and the build
 * log would show it redacted.
 */
const namesHost = (label: MigrationLabel) =>
  label === "dev" || label === "Neon branch";

/** The line a run opens with. */
export function migratingLine(label: MigrationLabel, host: string) {
  return namesHost(label)
    ? `Migrating the ${label} database at ${host}`
    : `Migrating the ${label} database`;
}

/** Why a run refuses a pooled URL: Neon's transaction pooler can't hold the migration lock. */
export function pooledHostError(label: MigrationLabel, host: string) {
  const what = namesHost(label) ? host : `The ${label} database URL`;

  return `✗ ${what} is the pooled host: migrations need the direct (unpooled) connection; nothing was migrated.`;
}

/**
 * Why `pnpm db:migrate` must not run against `host` from CI, or null when it may. In CI it only
 * reaches the Neon branch this run is for (`CI_DB_HOST`), the Migration test's or staging's, and never prod (`NEON_PROD_HOST`), so a
 * mistake in the workflow can't migrate prod from GitHub. Outside CI it always may.
 */
export function ciRefusal(host: string, env: NodeJS.Dict<string>) {
  if (!env.CI) {
    return null;
  }

  if (host === env.CI_DB_HOST && host !== env.NEON_PROD_HOST) {
    return null;
  }

  return `Refusing to migrate ${host} from CI: it isn't this run's Neon branch`;
}

/**
 * Why the deploy-time migration skips this build, or null when it migrates. Only a Vercel
 * production build migrates; it goes by VERCEL_ENV, not the URL, because a preview's URL may
 * point at prod too.
 */
export function deploySkip(env: NodeJS.Dict<string>) {
  if (env.VERCEL_ENV === "production") {
    return null;
  }

  return `Skipping migrations: VERCEL_ENV is ${env.VERCEL_ENV || "unset"}; only production builds migrate`;
}

const journalSchema = z.object({
  entries: z.array(z.object({ tag: z.string(), when: z.number() })),
});

export type JournalEntry = z.infer<typeof journalSchema>["entries"][number];

/** The migrations in `drizzle/`, oldest first, as drizzle-kit's journal lists them. */
export function readJournal(): JournalEntry[] {
  return journalSchema.parse(
    JSON.parse(
      readFileSync(join(ROOT, "drizzle", "meta", "_journal.json"), "utf8"),
    ),
  ).entries;
}

/**
 * The migrations drizzle-kit will apply, given the `created_at` of the newest one the database has
 * run (null when it has run none). Same rule as drizzle's migrator: every entry newer than that.
 */
export function pendingMigrations(
  journal: JournalEntry[],
  lastAppliedAt: number | null,
) {
  return journal.filter(
    (entry) => lastAppliedAt === null || entry.when > lastAppliedAt,
  );
}

/** `created_at` of the newest migration the database has run, or null before the first one. */
async function lastAppliedAt(client: Client) {
  const table = await client.query<{ present: boolean }>(
    "SELECT to_regclass('drizzle.__drizzle_migrations') IS NOT NULL AS present",
  );

  if (!table.rows[0]?.present) {
    return null;
  }

  const last = await client.query<{ created_at: string }>(
    "SELECT created_at FROM drizzle.__drizzle_migrations ORDER BY created_at DESC LIMIT 1",
  );

  return last.rows.length ? Number(last.rows[0].created_at) : null;
}

/**
 * Applies the pending migrations in `drizzle/` to `url` while holding the migration lock, and
 * returns the exit code. drizzle-kit applies them all in one transaction, so a failure leaves the
 * schema as it was. Both URL variables are set to `url` so `drizzle.config.ts` can't pick up a
 * different one from an env file.
 */
export async function migrate(url: string, label: MigrationLabel) {
  const host = hostOf(url);

  if (!host) {
    console.error(`✗ ${BAD_URL}; nothing was migrated.`);

    return 1;
  }

  // A session lock taken through Neon's transaction pooler neither serializes runs nor reliably lets go.
  if (host.includes("-pooler.")) {
    console.error(pooledHostError(label, host));

    return 1;
  }

  console.log(migratingLine(label, host));
  const client = new Client(url);

  await client.connect();

  try {
    console.log("Waiting for the migration lock…");
    await client.query(`SET lock_timeout = '${LOCK_TIMEOUT}'`);

    try {
      await client.query("SELECT pg_advisory_lock($1)", [MIGRATION_LOCK]);
    } catch (error) {
      // 55P03: lock_not_available, the timeout ran out.
      if (!(
        error instanceof Error &&
        "code" in error &&
        error.code === "55P03"
      )) {
        throw error;
      }

      console.error(
        `✗ Another migration held the lock for over ${LOCK_TIMEOUT}; nothing was migrated.`,
      );

      return 1;
    }

    console.log("Holding the migration lock");
    const pending = pendingMigrations(
      readJournal(),
      await lastAppliedAt(client),
    );

    if (pending.length === 0) {
      console.log("No pending migrations");

      return 0;
    }

    console.log(
      `Pending migrations: ${pending.map((entry) => entry.tag).join(", ")}`,
    );
    // Spawned, not spawnSync, so the lock's connection stays served while drizzle-kit runs.
    const run = spawn(DRIZZLE_KIT, ["migrate"], {
      stdio: "inherit",
      env: { ...process.env, DATABASE_URL: url, DATABASE_URL_UNPOOLED: url },
    });
    const closed: unknown[] = await once(run, "close");
    const code = closed[0];

    return typeof code === "number" ? code : 1;
  } finally {
    // Closing the session releases the lock.
    await client.end();
  }
}
