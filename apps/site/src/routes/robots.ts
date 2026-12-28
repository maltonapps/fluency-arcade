import { env } from "cloudflare:workers";

import { robotsTxt } from "../features/search/crawlers";
import type { Route } from "./+types/robots";

/** Answered by the Worker, not built ahead of time: what it says depends on the address. */
export function loader({ request }: Route.LoaderArgs) {
  return new Response(robotsTxt(request.url, env.SITE_URL), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
