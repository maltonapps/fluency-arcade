import { env } from "cloudflare:workers";
import { createRequestHandler } from "react-router";

import { setUpApiEntrance } from "./features/account/apiEntrance";
import { privately } from "./features/account/privately";

setUpApiEntrance(env.API);

const handle = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

/** The website's Worker: answers what isn't a file built ahead of time (the signed-in pages, `robots.txt` and unknown addresses). */
export default {
  fetch: async (request) => privately(await handle(request)),
} satisfies ExportedHandler<Env>;
