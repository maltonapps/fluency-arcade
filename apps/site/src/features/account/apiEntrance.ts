import { VISITOR_ADDRESS_HEADER } from "@fluency-arcade/core/lib/visitorAddress";

/** The API Worker's entrance for this website, a service binding (`API` in `wrangler.jsonc`). */
interface Entrance {
  fetch: (address: string, init: RequestInit) => Promise<Response>;
}

let entrance: Entrance | undefined;

/** Called once as the Worker starts, with its binding. */
export function setUpApiEntrance(api: Entrance | undefined) {
  entrance = api;
}

/**
 * Asks the API for `visitor` by the website's own way in (ADR 0046), saying
 * where they are, as the API counts requests by address. Throws with no
 * address to pass on: every player would share one count, and a few busy ones
 * would shut out the rest.
 */
export async function askThroughEntrance(
  visitor: Request,
  address: string,
  init: RequestInit = {},
): Promise<Response> {
  // Cloudflare writes it on every request from outside, over any value sent.
  const from = visitor.headers.get("cf-connecting-ip");

  if (!entrance) {
    throw new Error("There is no way to the API: no API binding, no API_URL");
  }

  if (!from) {
    throw new Error("The visitor's request has no address to pass on");
  }

  const headers = new Headers(init.headers);

  headers.set(VISITOR_ADDRESS_HEADER, from);

  // The binding leads to the API whatever the host; a request must name one.
  return entrance.fetch(new URL(address, "https://api.internal").href, {
    ...init,
    headers,
  });
}
