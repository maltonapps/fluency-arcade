# The API is its own app on Cloudflare Workers

Three clients need the same server: the new website, the game app in a browser and the installed phone apps. Until now the API was part of the Next.js site, which is going away (#1516). So the API becomes an app of its own, and the clients only fetch from it (Matt, 2026-12-28, #1520). It is built and tested, not live: today's site still answers `/api`.

**`apps/api` is a small Hono app on a Cloudflare Worker.** It has a table of addresses and little else: it finds the route, says `Cache-Control: private, no-store` where a route says nothing, and answers an unknown address with an empty 404, a wrong method with an empty 405 and an unexpected error with an empty 500. The addresses are today's, as installed phone apps call them.

**`packages/server` is the one copy of the server code**: the database and its schema, Better Auth, the emails, and every route in `src/routes/`. `apps/api` and today's site both import it, so it imports neither Next.js, Hono, a Sentry package nor an app; its ESLint config enforces it. What only today's site's pages need (cached reads, server actions) stays in `apps/web`, and so do the migrations, which its production build applies (ADR 0014), until it is retired.

**The Worker keeps nothing about a player between requests.** There is no cache: every read asks the database, and clients keep their own copies. What stays in memory is the same for everyone (the auth and database objects, the packs), apart from Better Auth's count of recent sign-in tries by visitor address, for seconds to a minute. Each copy of the Worker counts alone, so #1521 replaces it.

**Sign-in's protections are set in our own options, and without a sign-in secret the Worker answers nobody.** Better Auth limits repeated sign-in tries, refuses its own public default secret and hides its error page only where `NODE_ENV` says production. Next.js sets that as it runs; a Worker doesn't, and the first version limited nothing and would have taken a session anyone made up. So `apps/api` turns the limit on, names the error page's address and hands over the secret itself (`setUpAuth`), whatever `NODE_ENV` says. Refusing the public default when someone sets it as the secret still rests on `NODE_ENV`, which `wrangler.jsonc` sets to `production`. With no `BETTER_AUTH_SECRET` every address answers an empty 500, except under `pnpm dev:api`, which sets `LOCAL_API`.

**Without its other live settings the Worker is a test copy.** The code still reads Vercel's own two variables for "is this the live site" and the site's address (`packages/server/src/config/deployment.ts`). A Worker has neither, so it never takes itself for the live site: with no `RESEND_API_KEY` it logs an email's link instead of sending it. Naming them for Cloudflare comes with the deployment (#1522). Error reports only reach the Worker's own log until Sentry is set up (#1521, `apps/api/src/reporter.ts`).

**Its checks run against both servers** (`api.yml`, `pnpm test:api`): the same requests to the Worker, in Cloudflare's local runtime, and to today's site must get the same answers; a duel is saved whole and once; two accounts never get each other's data; and an account's whole life works, with one password on both servers. The comparison goes when today's site does.

## Considered options

- **Next.js on Cloudflare**, through an adapter. Rejected: the clients need only an API, and the pages are leaving Next.js too, so it would carry a framework to answer some twenty addresses.
- **The API inside the new website's Worker.** Rejected: the game app and the phone apps would depend on the website's deploys, and a fault in one would stop both.
- **Routing by hand.** Rejected: matching addresses and methods is solved, and Better Auth documents Hono.
- **A cache in the API** for the daily set or topic counts. Left out until one proves slow.
- **Copying the server code into `apps/api`.** Rejected: today's site is live until the switch, and two copies would drift.
