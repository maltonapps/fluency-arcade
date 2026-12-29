import { setUpErrorReports } from "@fluency-arcade/server/errorReports";
import { honoMiddleware, setUser, withSentry } from "@sentry/cloudflare";
import { env, waitUntil, WorkerEntrypoint } from "cloudflare:workers";
import { Hono } from "hono";

import { app } from "./app.ts";
import { reportOptions } from "./reports.ts";
import { setUpSignIn } from "./signIn.ts";
import { fromWebsite } from "./visitorAddress.ts";

setUpSignIn({ limits: env, afterAnswer: waitUntil });

setUpErrorReports((id) => {
  setUser(id === null ? null : { id });
});

/** The app with each error report named after its route, as Sentry's Hono guide sets it up under Wrangler. */
const reported = new Hono();

reported.use(honoMiddleware(reported));
reported.route("/", app);
// Hono takes over a routed app's routes and error handler, but not its `notFound`.
reported.notFound((c) => c.body(null, 404));

/**
 * The website's own way in: its Worker reads the API for a signed-in player,
 * so it passes their address on for the limits. Reached only by a service
 * binding in our own Cloudflare account that names it; it has no address on
 * the internet.
 */
class WebsiteEntrance extends WorkerEntrypoint {
  override fetch(request: Request) {
    return reported.fetch(fromWebsite(request), this.env, this.ctx);
  }
}

export const Website = withSentry(reportOptions, WebsiteEntrance);

/** The Worker: Cloudflare calls its `fetch` for every request from outside. */
export default withSentry(reportOptions, { fetch: reported.fetch });
