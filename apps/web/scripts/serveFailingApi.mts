/**
 * Stands between the website and today's site in the website's browser tests,
 * so a test can make one of its reads fail: the website reads with the
 * visitor's session cookies, and an address starting with the one in FAIL_COOKIE
 * answers 500. Everything else goes on to today's site.
 *
 * `pnpm failing-api:serve <port> <today's site's address>`
 */
import { createServer, request } from "node:http";

/** The cookie a test names the failing address in, as `encodeURIComponent` writes it. Named as a session's, as the website sends no other. */
const FAIL_COOKIE = "better-auth.session_e2e_fail";

const [port, website] = process.argv.slice(2);

if (!port || !website) {
  throw new Error(
    "Usage: pnpm failing-api:serve <port> <today's site's address>",
  );
}

createServer((req, res) => {
  const { method, headers, url = "/" } = req;
  const fails = headers.cookie
    ?.split("; ")
    .find((c) => c.startsWith(`${FAIL_COOKIE}=`))
    ?.slice(FAIL_COOKIE.length + 1);

  if (fails && url.startsWith(decodeURIComponent(fails))) {
    res.writeHead(500).end();

    return;
  }

  const onward = request(
    new URL(url, website),
    { method, headers },
    (answer) => {
      res.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(res);
    },
  );

  onward.on("error", () => res.writeHead(502).end());
  req.pipe(onward);
}).listen(Number(port));
