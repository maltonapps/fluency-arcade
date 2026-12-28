/** What `pnpm dev:api` signs with when `apps/web/.env.local` has no secret. */
const LOCAL_SECRET = "only-for-pnpm-dev-api-on-your-own-machine";

/**
 * The secret sessions are signed with. Without one the API answers nobody:
 * Better Auth would sign with a secret anyone can read, and take a session
 * anyone made up. Only `pnpm dev:api` does without, by setting `LOCAL_API`.
 */
export function authSecret(): string {
  const { BETTER_AUTH_SECRET, LOCAL_API } = process.env;

  if (BETTER_AUTH_SECRET) {
    return BETTER_AUTH_SECRET;
  }

  if (LOCAL_API === "true") {
    return LOCAL_SECRET;
  }

  throw new Error("BETTER_AUTH_SECRET isn't set, so the API answers nobody.");
}
