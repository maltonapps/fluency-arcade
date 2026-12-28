# The API is its own app on Cloudflare Workers

Three clients need the same server: the new website, the game app in a browser and the installed phone apps. Until now the API was part of the Next.js site, which is going away (#1516). So the API becomes an app of its own, and the clients only fetch from it (Matt, 2026-12-28, #1520). It is built and tested, not live: today's site still answers `/api`.

**`apps/api` is a small Hono app on a Cloudflare Worker.** It has a table of addresses and little else: it finds the route, says `Cache-Control: private, no-store` where a route says nothing, and answers an unknown address with an empty 404, a wrong method with an empty 405 and an unexpected error with an empty 500. The addresses are today's, as installed phone apps call them.

**`packages/server` is the one copy of the server code**: the database and its schema, Better Auth, the emails, and every route in `src/routes/`. `apps/api` and today's site both import it, so it imports neither Next.js, Hono, a Sentry package nor an app; its ESLint config enforces it. What only today's site's pages need (cached reads, server actions) stays in `apps/web`, and so do the migrations, which its production build applies (ADR 0014), until it is retired.

**The Worker keeps nothing about a player between requests.** There is no cache: every read asks the database, and clients keep their own copies. What stays in memory is the same for everyone (the auth and database objects, the packs).

**Sign-in's protections are set in our own options, and without a sign-in secret the Worker answers nobody.** Better Auth limits repeated tries, refuses its own public default secret and hides its error page only where `NODE_ENV` says production. Next.js sets that as it runs; a Worker doesn't, and the first version limited nothing and would have taken a session anyone made up. So `apps/api` turns the limit on, names the error page's address and hands over the secret itself (`setUpAuth`), whatever `NODE_ENV` says. Refusing the public default when someone sets it as the secret still rests on `NODE_ENV`, which `wrangler.jsonc` sets to `production`. With no `BETTER_AUTH_SECRET` every address answers an empty 500, except under `pnpm dev:api`, which sets `LOCAL_API`.

**Requests are counted by Cloudflare's rate limiting, and live that is approximate** (Matt, 2026-12-28, #1521). Better Auth's own limits stay (three sign-in tries in ten seconds, three password resets in a minute, a hundred of anything else in ten seconds, session reads included, for one visitor at one address of ours); only the counting moved out of the Worker's memory, to one Cloudflare limit for each of the three (`ratelimits` in `apps/api/wrangler.jsonc`, `src/limits.ts`). In the local runtime a fourth wrong password within ten seconds is always refused. Live, Cloudflare counts in each of its locations alone and shares the counts there with a delay, so a few more can get through. Its limits last ten or sixty seconds and no other time: if a Better Auth update brings another limit, requests to that address fail until it is set up.

**The website comes in by its own way.** Its Worker reads the API for signed-in players, so without more every player would count as one visitor. It reaches the API through a service binding to the entrance `Website` (`src/index.ts`), which has no address on the internet, and passes the player's address on in `x-visitor-address`. Only that entrance reads the header, and it refuses a request without one: all players would share one count. The website refuses to ask without one too. Everyone else is counted by `cf-connecting-ip`, which Cloudflare writes itself.

**What an answer doesn't wait for is finished after it.** Better Auth's emails go out through Cloudflare's `waitUntil`. An email that can't be sent is reported, and the player isn't told, as on today's site: Better Auth logs the error in both.

**Without its other live settings the Worker is a test copy.** The code still reads Vercel's own two variables for "is this the live site" and the site's address (`packages/server/src/config/deployment.ts`). A Worker has neither, so it never takes itself for the live site: with no `RESEND_API_KEY` it logs an email's link instead of sending it. Naming them for Cloudflare comes with the deployment (#1522). With no `SENTRY_DSN` errors reach only the Worker's own log (ADR 0020).

**Its checks run against both servers** (`api.yml`, `pnpm test:api`): the same requests to the Worker, in Cloudflare's local runtime, and to today's site must get the same answers; a duel is saved whole and once; two accounts never get each other's data; and an account's whole life works, with one password on both servers. The comparison goes when today's site does.

## Considered options

- **Next.js on Cloudflare**, through an adapter. Rejected: the clients need only an API, and the pages are leaving Next.js too, so it would carry a framework to answer some twenty addresses.
- **The API inside the new website's Worker.** Rejected: the game app and the phone apps would depend on the website's deploys, and a fault in one would stop both.
- **Routing by hand.** Rejected: matching addresses and methods is solved, and Better Auth documents Hono.
- **A cache in the API** for the daily set or topic counts. Left out until one proves slow.
- **Copying the server code into `apps/api`.** Rejected: today's site is live until the switch, and two copies would drift.
- **Counting requests in a Durable Object**, exact everywhere, or in a table of our own (#1521). Matt chose Cloudflare's rate limiting, knowing it is approximate: the first is a class of our own to look after, the second a migration and more database work on every `/api/auth` request.
