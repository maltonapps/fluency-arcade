import {
  captureConsoleIntegration,
  type CloudflareOptions,
  type ErrorEvent,
} from "@sentry/cloudflare";

/** The values of a failed query, which Drizzle writes at the end of its message: an email, an answer. */
const QUERY_VALUES = /\nparams: [\s\S]*/;

const EMAIL = /[^\s"'<>(),:;=]+@[^\s"'<>(),:;]+/g;

const withoutValues = (text: string) =>
  text.replace(QUERY_VALUES, "").replace(EMAIL, "<email>");

/**
 * An error report with nothing of the player's but the account id (ADR
 * 0020). Sentry's own switches (`dataCollection`) don't cover what an error's
 * text or a logged value holds, the address asked for (a password reset's
 * has its token) or the visitor's time zone. The route's name says where it was.
 */
export function withoutPlayer(event: ErrorEvent): ErrorEvent {
  const id = event.user?.id;
  const report = { ...event, contexts: { ...event.contexts } };

  delete report.user;
  delete report.request;
  delete report.extra;
  delete report.breadcrumbs;
  delete report.contexts.culture;

  if (id !== undefined) {
    report.user = { id };
  }

  if (event.message !== undefined) {
    report.message = withoutValues(event.message);
  }

  if (event.exception?.values) {
    report.exception = {
      values: event.exception.values.map((one) => ({
        ...one,
        ...(one.value !== undefined && { value: withoutValues(one.value) }),
      })),
    };
  }

  return report;
}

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
  beforeSend: withoutPlayer,
});
