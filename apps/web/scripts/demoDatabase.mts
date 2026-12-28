import { DEV_DATABASE_URL } from "@fluency-arcade/server/localProxy";

import { hostOf } from "./migrate.mts";

/** The Neon dev project's endpoint (README: Accounts), kept as a fallback for the local database. */
const NEON_DEV_ENDPOINT = "ep-solitary-river-bjkvvvl2";

/** Whether `pnpm db:demo-account` may write to `host`: a development database, local or Neon's, and nothing else. */
export const takesDemoAccount = (host: string) =>
  host === hostOf(DEV_DATABASE_URL) ||
  host.startsWith(`${NEON_DEV_ENDPOINT}.`) ||
  host.startsWith(`${NEON_DEV_ENDPOINT}-pooler.`);
