import { authClient } from "./authClient";

type Init = Omit<RequestInit, "headers"> & { headers?: Record<string, string> };

/**
 * A request sent as the signed-in account: the session's cookie comes from
 * the secure store, as Better Auth's Expo plugin documents. It is sent by
 * hand; the device's own cookie jar stays out of it.
 */
export const withSession = async (init: Init = {}): Promise<RequestInit> => ({
  ...init,
  credentials: "omit",
  headers: { ...init.headers, Cookie: await authClient.getCookie() },
});
