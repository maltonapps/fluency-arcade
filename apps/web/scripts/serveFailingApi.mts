/**
 * The website's address in its browser tests: as it will be live, `/api` is
 * the API (today's site's here) and everything else the website. A test can
 * make an API read fail: the website reads with the visitor's session
 * cookies, and an address starting with the one in FAIL_COOKIE answers 500.
 *
 * `pnpm website-front:serve <port> <today's site's address> <the website's>`
 */
import { createServer, request } from "node:http";

/** The cookie a test names the failing address in, as `encodeURIComponent` writes it. Named as a session's, as the website sends no other. */
const FAIL_COOKIE = "better-auth.session_e2e_fail";

const [port, today, website] = process.argv.slice(2);

if (!port || !today || !website) {
  throw new Error(
    "Usage: pnpm website-front:serve <port> <today's site's address> <the website's>",
  );
}

createServer((req, res) => {
  const { method, headers, url = "/" } = req;
  const forApi = url.startsWith("/api/");
  const fails = headers.cookie
    ?.split("; ")
    .find((c) => c.startsWith(`${FAIL_COOKIE}=`))
    ?.slice(FAIL_COOKIE.length + 1);

  if (forApi && fails && url.startsWith(decodeURIComponent(fails))) {
    res.writeHead(500).end();

    return;
  }

  const onward = request(
    new URL(url, forApi ? today : website),
    { method, headers },
    (answer) => {
      res.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(res);
    },
  );

  onward.on("error", () => res.writeHead(502).end());
  req.pipe(onward);
}).listen(Number(port));
