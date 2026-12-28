/**
 * The local databases: the browser tests' throwaway one (ADR 0021, `e2e/compose.yml`) and the
 * development one (`compose.yml`), each a Postgres container behind Neon's local HTTP proxy, never
 * a Neon branch or prod. The app's Neon HTTP driver reaches them through their proxy; every other
 * database URL keeps Neon's own endpoint. No `server-only`: the database scripts use it too.
 */
import { neonConfig } from "@neondatabase/serverless";

/** Resolves to 127.0.0.1 in public DNS, so it names the local machine without a hosts entry. */
const HOST = "db.localtest.me";

export const TEST_DATABASE_URL = `postgresql://postgres:postgres@${HOST}:5432/main`;

export const DEV_DATABASE_URL = `postgresql://postgres:postgres@${HOST}:5433/main`;

/** Each local database's proxy port, by its Postgres port; a URL without a port means 5432. */
const PROXY_PORTS: Partial<Record<string, number>> = {
  "": 4444,
  "5432": 4444,
  "5433": 4445,
};

/** Where the Neon HTTP driver sends queries for `url`: a local database's proxy, or null for Neon's own endpoint. */
export function localProxyEndpoint(url: string) {
  if (!URL.canParse(url)) {
    return null;
  }

  const { hostname, port } = new URL(url);
  const proxyPort = PROXY_PORTS[port];

  return hostname === HOST && proxyPort
    ? `http://${HOST}:${proxyPort}/sql`
    : null;
}

/** Points the Neon HTTP driver at `url`'s local proxy; for a Neon URL it changes nothing. */
export function routeToLocalProxy(url: string) {
  const local = localProxyEndpoint(url);

  if (local) {
    neonConfig.fetchEndpoint = local;
  }
}
