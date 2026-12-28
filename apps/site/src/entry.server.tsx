import { renderToReadableStream } from "react-dom/server";
import { type EntryContext, ServerRouter } from "react-router";

import { READ_LIMIT_MS } from "./features/account/accountApi";

/** React Router gives up on a read still on its way after this: later than the read itself does, so its part shows RETRY. */
export const streamTimeout = READ_LIMIT_MS + 1000;

/**
 * Renders a page on Cloudflare's runtime (React Router's default entry is
 * Node's). It answers once everything outside a Suspense boundary is
 * rendered, which is the whole of a public page, so a failed render answers
 * 500 rather than half a page; a signed-in page's reads stream in after.
 */
export default async function handleRequest(
  request: Request,
  status: number,
  headers: Headers,
  context: EntryContext,
) {
  const page = await renderToReadableStream(
    <ServerRouter context={context} url={request.url} />,
    {
      signal: AbortSignal.timeout(streamTimeout + 1000),
      onError: (error) => {
        console.error(error);
      },
    },
  );

  headers.set("Content-Type", "text/html; charset=utf-8");

  return new Response(page, { status, headers });
}
