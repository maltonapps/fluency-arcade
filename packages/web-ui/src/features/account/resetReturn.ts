import type { EmailPanel } from "@fluency-arcade/core/features/account/emailPanel";

/** An emailed link's return: the token a new password is saved with (null once it ran out, or from a confirm link) and the panel's first state. */
export type ResetReturn = { token: string | null; panel: EmailPanel };

/** The reset link's return in an address's query, or null when it isn't one. */
export function parseResetReturn(search: string): ResetReturn | null {
  const params = new URLSearchParams(search);

  if (!params.has("reset")) {
    return null;
  }

  const token = params.get("token");

  return token
    ? { token, panel: { mode: "reset", notice: null } }
    : { token: null, panel: { mode: "forgot", notice: "linkExpired" } };
}

/** The reset link's query parameters, the only ones the hub keeps from the language step. */
export const RESET_PARAMS = ["reset", "token", "error"];

/**
 * Where the language step sends the player: the hub, keeping the reset
 * link's return from `search` (an address's query, sent by the browser) so
 * the panel still opens on a browser that hadn't chosen a language.
 */
export function hubPath(search: unknown): string {
  const from = new URLSearchParams(typeof search === "string" ? search : "");

  if (!from.has("reset")) {
    return "/";
  }

  const kept = new URLSearchParams();

  for (const key of RESET_PARAMS) {
    const value = from.get(key);

    if (value != null) {
      kept.set(key, value);
    }
  }

  return `/?${kept.toString()}`;
}
