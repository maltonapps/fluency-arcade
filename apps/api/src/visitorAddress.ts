import { VISITOR_ADDRESS_HEADER } from "@fluency-arcade/core/lib/visitorAddress";

/** Cloudflare's own header: it writes the visitor's address there on every request from outside, over any value they sent. */
export const ADDRESS_HEADER = "cf-connecting-ip";

/**
 * A request our own website makes for a visitor, as if the visitor made it:
 * from the address the website passes on. Only the way in that no outsider
 * can reach calls it (`Website` in `index.ts`); anywhere else the header it
 * reads means nothing. With no address passed on it throws, and so is
 * reported: Better Auth would count every player as one.
 */
export function fromWebsite(request: Request): Request {
  const headers = new Headers(request.headers);
  const address = headers.get(VISITOR_ADDRESS_HEADER);

  if (!address) {
    throw Object.assign(new Error("The website passed on no address"), {
      code: "NO_VISITOR_ADDRESS",
    });
  }

  headers.set(ADDRESS_HEADER, address);

  return new Request(request, { headers });
}
