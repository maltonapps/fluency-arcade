import { createRequestHandler } from "react-router";

const handle = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

/** The website's Worker: answers what isn't a file built ahead of time (`robots.txt` and unknown addresses). */
export default {
  fetch: (request) => handle(request),
} satisfies ExportedHandler<Env>;
