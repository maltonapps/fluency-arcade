import { TEST_DATABASE_URL } from "@fluency-arcade/server/localProxy";

/** What a served build runs on, at `url`: the test database, and accounts for that address. */
export const serverEnv = (url: string) => ({
  DATABASE_URL: TEST_DATABASE_URL,
  DATABASE_URL_UNPOOLED: TEST_DATABASE_URL,
  BETTER_AUTH_URL: url,
});
