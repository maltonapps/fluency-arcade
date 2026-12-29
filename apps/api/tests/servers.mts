/**
 * The two servers `pnpm test:api` starts on the throwaway test database: the
 * Worker, and today's site, which it must answer like until that is retired.
 */
import { randomInt } from "node:crypto";
import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { stripVTControlCharacters } from "node:util";

import { PLAYED_AS_HEADER } from "@fluency-arcade/core/lib/playedAsHeader";
import { getDb } from "@fluency-arcade/server/db";
import { TEST_DATABASE_URL } from "@fluency-arcade/server/localProxy";

/** `log` is the file its output goes to. */
export type Server = { name: string; url: string; log: string };

function setting(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} isn't set: run the checks with pnpm test:api.`);
  }

  return value;
}

export const API: Server = {
  name: "the API",
  url: setting("API_URL"),
  log: setting("API_LOG"),
};

/** The Worker with no `BETTER_AUTH_SECRET`. */
export const NO_SECRET: Server = {
  name: "the API without a secret",
  url: setting("NO_SECRET_URL"),
  log: setting("NO_SECRET_LOG"),
};

/** The Worker with a parent domain, asked at `www`; `SHARED_PLAY` is the same one, asked at `play`. */
export const SHARED: Server = {
  name: "the API at www",
  url: setting("SHARED_URL"),
  log: setting("SHARED_LOG"),
};

export const SHARED_PLAY: Server = {
  ...SHARED,
  name: "the API at play",
  url: setting("SHARED_PLAY_URL"),
};

/** The Worker whose database never answers. */
export const FAILING: Server = {
  name: "the API without its database",
  url: setting("FAILING_URL"),
  log: setting("FAILING_LOG"),
};

/** The website's Worker, which asks `API` for its visitors. */
export const WEBSITE: Server = {
  name: "the website",
  url: setting("WEBSITE_URL"),
  log: setting("WEBSITE_LOG"),
};

/** Where a check listens as Sentry and Resend. */
export const STAND_INS_URL = setting("STAND_INS_URL");

export const SITE: Server = {
  name: "today's site",
  url: setting("SITE_URL"),
  log: setting("SITE_LOG"),
};

/** The throwaway test database (ADR 0021), never another. */
export function testDb() {
  process.env.DATABASE_URL = TEST_DATABASE_URL;

  return getDb();
}

/** An answer, read whole. */
export type Answer = {
  status: number;
  headers: Headers;
  cookies: string[];
  body: string;
};

/** An address of its own for each client, as both servers limit tries by it: today's site reads the first header, the API Cloudflare's. */
export function newVisitor() {
  const address = `10.${[1, 2, 3].map(() => randomInt(1, 255)).join(".")}`;

  return { "x-forwarded-for": address, "cf-connecting-ip": address };
}

/** A browser or, with `app`, the installed phone app: it keeps the cookies it is given and sends them back. */
export class Client {
  readonly jar = new Map<string, string>();
  private readonly server: Server;
  private readonly identity: Record<string, string>;

  constructor(server: Server, { app = false } = {}) {
    this.server = server;
    this.identity = {
      ...newVisitor(),
      ...(app ? { "expo-origin": "fluencyarcade://" } : { origin: server.url }),
    };
  }

  get cookie() {
    return [...this.jar].map(([name, value]) => `${name}=${value}`).join("; ");
  }

  async send(method: string, path: string, body?: unknown): Promise<Answer> {
    const answer = await ask(
      this.server,
      { method, path, body },
      this.cookie,
      this.identity,
    );

    for (const line of answer.cookies) {
      const [, name = "", value = ""] = /^([^=]+)=([^;]*)/.exec(line) ?? [];

      if (value === "" || /; max-age=0(;|$)/i.test(line)) {
        this.jar.delete(name);
      } else {
        this.jar.set(name, value);
      }
    }

    return answer;
  }
}

/** `playedAs` is the account an app says a save was made as; an installed app from before that says none. */
export type Asked = {
  method?: string;
  path: string;
  body?: unknown;
  playedAs?: string;
};

/** One request, with nothing kept from it. A `body` that is a string is sent as it is. */
export async function ask(
  server: Server,
  { method = "GET", path, body, playedAs }: Asked,
  cookie = "",
  headers: Record<string, string> = newVisitor(),
): Promise<Answer> {
  const response = await fetch(new URL(path, server.url), {
    method,
    redirect: "manual",
    headers: {
      ...headers,
      ...(cookie && { cookie }),
      ...(playedAs !== undefined && { [PLAYED_AS_HEADER]: playedAs }),
      ...(body !== undefined && { "content-type": "application/json" }),
    },
    ...(body !== undefined && {
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  });

  return {
    status: response.status,
    headers: response.headers,
    cookies: response.headers.getSetCookie(),
    body: await response.text(),
  };
}

/** A JSON answer with every list in one order, for one the database or a shuffle gives in any. */
export const inAnyOrder = (body: string) =>
  JSON.stringify(JSON.parse(body), (_, value: unknown) =>
    Array.isArray(value)
      ? value
          .map((entry) => JSON.stringify(entry))
          .sort()
          .map((entry) => JSON.parse(entry) as unknown)
      : value,
  );

/**
 * Waits for the next ten seconds by the clock, if these are half over: the
 * Workers' limits count from one ten seconds to the next, so tries on both
 * sides of the change are never too many.
 */
export async function freshLimits() {
  const left = 10_000 - (Date.now() % 10_000);

  if (left < 5_000) {
    await sleep(left);
  }
}

const EMAIL_WAIT_MS = 10_000;

/** The link in the newest `kind` email to `to`: with no `RESEND_API_KEY`, a server logs it instead of sending it. */
export async function emailedLink(server: Server, kind: string, to: string) {
  const start = `Email not sent (no RESEND_API_KEY): ${kind} for ${to}: `;
  const giveUpAt = Date.now() + EMAIL_WAIT_MS;

  for (;;) {
    const log = stripVTControlCharacters(readFileSync(server.log, "utf8"));
    const found = log.split(start).slice(1).at(-1);

    if (found) {
      return new URL(found.split(/\s/, 1)[0] ?? "");
    }

    if (Date.now() > giveUpAt) {
      throw new Error(`${server.name} sent no ${kind} email to ${to}.`);
    }

    await sleep(100);
  }
}
