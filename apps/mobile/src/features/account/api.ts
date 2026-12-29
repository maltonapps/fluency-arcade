import { PLAYED_AS_HEADER } from "@fluency-arcade/core/lib/playedAsHeader";

import { API_URL } from "@/config/addresses";

import { withSession } from "./withSession";

/** A refusal from one of the server's API routes, with its status. */
export class ApiError extends Error {
  readonly status: number;

  constructor(path: string, status: number) {
    super(`${path}: ${String(status)}`);
    this.status = status;
  }
}

/** A call to one of the server's API routes as the signed-in account (`withSession`). Rejects when offline or when the server refuses it. */
export async function api(
  path: string,
  init?: Omit<RequestInit, "headers"> & { headers?: Record<string, string> },
): Promise<Response> {
  const response = await fetch(`${API_URL}${path}`, await withSession(init));

  if (!response.ok) {
    throw new ApiError(path, response.status);
  }

  return response;
}

/**
 * `api` for a save: it names the account it was made as, and the server
 * refuses it for any other, as another page can have changed the browser's
 * session. Rejects with no account too, rather than save to whoever is signed in.
 */
export async function saveAs(
  account: string | undefined,
  path: string,
  init: { method: "POST" | "PUT"; body: string },
): Promise<Response> {
  if (account === undefined) {
    throw new Error("No account to save to");
  }

  return api(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      [PLAYED_AS_HEADER]: account,
    },
  });
}
