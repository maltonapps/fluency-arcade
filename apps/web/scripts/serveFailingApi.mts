/**
 * The website's address in its browser tests: as it will be live, `/api` is
 * the API (today's site's here) and everything else the website. A test can
 * make an API read fail: the website reads with the visitor's session
 * cookies, and an address starting with the one in FAIL_COOKIE answers 500.
 * The website's own reads name no visitor here, so each session gets an
 * address of its own, as it has live: Better Auth counts session reads by
 * address, and tests that shared one were refused (429).
 *
 * `pnpm website-front:serve <port> <today's site's address> <the website's>`
 */
import { createHash } from "node:crypto";
import { createServer, request } from "node:http";

/** The cookie a test names the failing address in, as `encodeURIComponent` writes it. Named as a session's, as the website sends no other. */
const FAIL_COOKIE = "better-auth.session_e2e_fail";

const [port, today, website] = process.argv.slice(2);

if (!port || !today || !website) {
  throw new Error(
    "Usage: pnpm website-front:serve <port> <today's site's address> <the website's>",
  );
}

/** An address for the visitor with these cookies, always the same one. */
function addressOf(cookies = "") {
  const [a, b, c] = createHash("sha256").update(cookies).digest();

  return `10.${a}.${b}.${c}`;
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
    {
      method,
      headers: {
        ...headers,
        "x-forwarded-for":
          headers["x-forwarded-for"] ?? addressOf(headers.cookie),
      },
    },
    (answer) => {
      res.writeHead(answer.statusCode ?? 502, answer.headers);
      answer.pipe(res);
    },
  );

  onward.on("error", () => res.writeHead(502).end());
  req.pipe(onward);
}).listen(Number(port));
