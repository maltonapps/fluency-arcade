import { privateReport } from "@fluency-arcade/server/privateReport";
import {
  captureConsoleIntegration,
  type CloudflareOptions,
} from "@sentry/cloudflare";

import { ADDRESS_WORDS } from "./app.ts";

/** What is ours in an error report: the Worker is one file, and its addresses are the app's. */
const OURS = {
  file: /^[\w./:-]*\bindex\.js$/,
  addressWords: ADDRESS_WORDS,
};

/**
 * What the API sends to Sentry (ADR 0020). No `SENTRY_DSN` turns it off. No
 * tracing. A logged error is reported too: Better Auth answers for its own
 * errors and only logs them.
 */
export const reportOptions = (): CloudflareOptions => ({
  dsn: process.env.SENTRY_DSN,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    stackFrameVariables: false,
    databaseQueryData: false,
  },
  maxBreadcrumbs: 0,
  integrations: [captureConsoleIntegration({ levels: ["error"] })],
  beforeSend: (event, hint) => privateReport(event, hint, OURS),
});
