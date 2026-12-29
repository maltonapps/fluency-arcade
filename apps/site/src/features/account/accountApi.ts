import { premiumFromJson } from "@fluency-arcade/core/features/premium/premium";
import { premiumAddress } from "@fluency-arcade/core/lib/apiAddresses";
import { isRecord } from "@fluency-arcade/core/lib/jsonGuards";

import { askThroughEntrance } from "./apiEntrance.ts";

/** A read that takes longer has failed: its part shows RETRY. */
export const READ_LIMIT_MS = 20_000;

/** Better Auth's session read. The website never renews a session, as today's pages don't. */
const SESSION_ADDRESS = "/api/auth/get-session?disableRefresh=true";

/** Better Auth's cookies that say who is signed in; `__Secure-` over https. */
const SESSION_COOKIE = /^(__Secure-)?better-auth\.session_/;

/** The session's cookies among all the visitor's; "" for none. */
const sessionCookies = (request: Request) =>
  (request.headers.get("cookie") ?? "")
    .split("; ")
    .filter((c) => SESSION_COOKIE.test(c))
    .join("; ");

/** The API answered, but with a status that isn't an answer to show. */
export class ApiRefusal extends Error {
  readonly status: number;

  constructor(address: string, status: number) {
    super(`${address} answered ${String(status)}`);
    this.status = status;
  }
}

/**
 * Reads the API as the visitor who made `request`: with their session's
 * cookies, and nothing else of theirs. One is made for each request and keeps nothing, so
 * no answer can reach another visitor. It asks at `apiUrl` (local
 * development and tests), or with none by the website's own way in.
 */
export function accountApi(request: Request, apiUrl: string) {
  const cookie = sessionCookies(request);

  /** The answer as `parse` reads it; throws when it isn't there or doesn't read. */
  return async function read<T>(
    address: string,
    parse: (json: unknown) => T | null,
  ): Promise<T> {
    const init: RequestInit = {
      headers: { accept: "application/json", ...(cookie && { cookie }) },
      cache: "no-store",
      // A cookie goes to the API's own address, never where it points.
      redirect: "manual",
      signal: AbortSignal.timeout(READ_LIMIT_MS),
    };
    const response = await (apiUrl
      ? fetch(new URL(address, apiUrl), init)
      : askThroughEntrance(request, address, init));

    if (!response.ok) {
      await response.body?.cancel();

      throw new ApiRefusal(address, response.status);
    }

    const answer = parse(await response.json());

    if (answer === null) {
      throw new Error(`${address} sent an answer this page can't read`);
    }

    return answer;
  };
}

export type AccountRead = ReturnType<typeof accountApi>;

/** A read, or "failed" when it throws: its part shows the load-failed line and RETRY, and the cause goes to the log. */
export async function orFailed<T>(read: Promise<T>): Promise<T | "failed"> {
  try {
    return await read;
  } catch (error) {
    console.error(error);

    return "failed";
  }
}

/** Who is signed in, wrapped, as no session is an answer too: Better Auth answers `null`. */
function sessionFromJson(
  json: unknown,
): { user: { id: string; name: string } | null } | null {
  if (json === null) {
    return { user: null };
  }

  return isRecord(json) &&
    isRecord(json.user) &&
    typeof json.user.id === "string" &&
    typeof json.user.name === "string"
    ? { user: { id: json.user.id, name: json.user.name } }
    : null;
}

/** The signed-in player, as every page's top bar shows them. */
export interface Visitor {
  id: string;
  name: string;
  /** Premium is on sale: the account menu has its row (ADR 0040). */
  premiumShown: boolean;
}

/** Who a page is for: the player, null for a visitor who isn't signed in, "failed" when that couldn't be read. */
export type VisitorRead = Visitor | null | "failed";

/** The signed-in player. */
export interface Player extends Visitor {
  /** A free account while premium is on sale: its premium stats are locked where it has played (#1435). */
  free: boolean;
}

/** The signed-in player; null for a visitor who isn't. Throws when either read fails: the page can't tell what to show. */
export async function readPlayer(read: AccountRead): Promise<Player | null> {
  const [session, premium] = await Promise.allSettled([
    read(SESSION_ADDRESS, sessionFromJson),
    read(premiumAddress(), premiumFromJson),
  ]);

  if (session.status === "rejected") {
    throw session.reason;
  }

  const { user } = session.value;

  // Premium is refused to a visitor who isn't signed in.
  if (user === null) {
    return null;
  }

  if (premium.status === "rejected") {
    throw premium.reason;
  }

  const { onSale, premium: has } = premium.value;

  return { ...user, premiumShown: onSale, free: onSale && !has };
}
