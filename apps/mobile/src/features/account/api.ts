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
