import { VISITOR_ADDRESS_HEADER } from "@fluency-arcade/core/lib/visitorAddress";

type Env = { API: { fetch: (request: Request) => Promise<Response> } };

/** Reads the API for a visitor as the website does: through its own way in, passing on the address Cloudflare gives. */
export default {
  fetch(request: Request, env: Env) {
    const headers = new Headers(request.headers);

    headers.set(
      VISITOR_ADDRESS_HEADER,
      request.headers.get("cf-connecting-ip") ?? "",
    );
    headers.delete("cf-connecting-ip");

    return env.API.fetch(new Request(request, { headers }));
  },
};
