/**
 * An answer no browser or cache keeps. The Worker says so of every answer it
 * makes, errors and redirects included, as any can depend on who asked: what
 * is the same for everyone is a file, built ahead of time.
 */
export function privately(answer: Response): Response {
  // A redirect's own headers can't be changed.
  const sent = new Response(answer.body, answer);

  sent.headers.set("Cache-Control", "private, no-store");

  return sent;
}
