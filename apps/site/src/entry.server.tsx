import { renderToReadableStream } from "react-dom/server";
import { type EntryContext, ServerRouter } from "react-router";

/**
 * Renders a page whole before answering, on Cloudflare's runtime (React
 * Router's default entry is Node's): a page built ahead of time is one file,
 * and a failed render answers 500 rather than half a page.
 */
export default async function handleRequest(
  request: Request,
  status: number,
  headers: Headers,
  context: EntryContext,
) {
  const page = await renderToReadableStream(
    <ServerRouter context={context} url={request.url} />,
  );

  await page.allReady;
  headers.set("Content-Type", "text/html; charset=utf-8");

  return new Response(page, { status, headers });
}
