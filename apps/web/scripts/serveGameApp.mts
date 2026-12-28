/**
 * Serves the game app's release build (`apps/mobile/dist/`) for its browser
 * tests, as its host will: an address that isn't a file answers with
 * `index.html`, and `/api` goes on to the website. Expo's own server can't
 * stand in for it: with `--no-dev` it leaves out the stylesheets.
 *
 * `pnpm game-app:serve <port> <website address>`
 */
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer, request } from "node:http";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [port, website] = process.argv.slice(2);

if (!port || !website) {
  throw new Error("Usage: pnpm game-app:serve <port> <website address>");
}

const DIST = fileURLToPath(new URL("../../mobile/dist/", import.meta.url));

const TYPES: Record<string, string> = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".woff2": "font/woff2",
};

/** The built file an address names, or the page itself. */
function fileAt(pathname: string) {
  const file = join(DIST, decodeURIComponent(pathname));
  const isFile =
    file.startsWith(DIST) && existsSync(file) && statSync(file).isFile();

  return isFile ? file : join(DIST, "index.html");
}

createServer((req, res) => {
  const { pathname } = new URL(req.url ?? "/", "http://localhost");

  if (pathname.startsWith("/api/")) {
    const { method, headers } = req;
    const onward = request(
      new URL(req.url ?? "/", website),
      { method, headers },
      (answer) => {
        res.writeHead(answer.statusCode ?? 502, answer.headers);
        answer.pipe(res);
      },
    );

    onward.on("error", () => res.writeHead(502).end());
    req.pipe(onward);

    return;
  }

  const file = fileAt(pathname);

  res.setHeader(
    "Content-Type",
    TYPES[extname(file)] ?? "application/octet-stream",
  );
  createReadStream(file).pipe(res);
}).listen(Number(port));
