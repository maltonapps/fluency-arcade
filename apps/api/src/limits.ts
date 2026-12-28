/** One of Cloudflare's rate limits (`ratelimits` in `wrangler.jsonc`). */
type Limiter = {
  limit: (options: { key: string }) => Promise<{ success: boolean }>;
};

/** Every limit Better Auth sets on one visitor's requests, as `wrangler.jsonc` names them. */
export type Limiters = Record<
  "LIMIT_3_IN_10S" | "LIMIT_3_IN_60S" | "LIMIT_100_IN_10S",
  Limiter
>;

/**
 * Counts one request against Better Auth's limit for it (`customStorage` in
 * its rate limiter), in Cloudflare's own counters instead of one Worker's
 * memory. They are approximate, and each Cloudflare location counts alone,
 * so a try or two over a limit can get through (ADR 0046). A limit they
 * aren't set up for throws: a new one of Better Auth's needs its own line in
 * `wrangler.jsonc`.
 */
export const countRequest =
  (limiters: Limiters) =>
  async (key: string, { max, window }: { max: number; window: number }) => {
    const byName: Partial<Record<string, Limiter>> = limiters;
    const name = `LIMIT_${String(max)}_IN_${String(window)}S`;
    const limiter = byName[name];

    if (!limiter) {
      throw new Error(`${name} isn't set up in wrangler.jsonc.`);
    }

    const { success } = await limiter.limit({ key });

    return { allowed: success, retryAfter: success ? null : window };
  };
