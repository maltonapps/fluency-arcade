import { setUpErrorReports } from "@fluency-arcade/server/errorReports";
import { privateReport } from "@fluency-arcade/server/privateReport";
import * as Sentry from "@sentry/nextjs";

import { NODE_WARNING, SENTRY_OPTIONS } from "@/config/sentry";
import { OURS } from "@/config/serverReports";

Sentry.init({
  ...SENTRY_OPTIONS,
  // A server fallback that hides a failure from the player (a presence check, a session read) still logs it, so it reaches Sentry too.
  integrations: [Sentry.captureConsoleIntegration({ levels: ["error"] })],
  ignoreErrors: [NODE_WARNING],
  beforeSend: (event, hint) => privateReport(event, hint, OURS),
});

setUpErrorReports((id) => {
  Sentry.setUser(id === null ? null : { id });
});
