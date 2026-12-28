/**
 * Where an error a route didn't expect is reported. Only the Worker's own
 * log so far: Sentry is set up here, with the account's id from
 * `setUpErrorReports`, in #1521.
 */
export function reportError(error: Error) {
  console.error(error);
}
