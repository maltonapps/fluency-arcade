# Accounts live in our own Postgres, signed in with OAuth through Better Auth

Signing in adds the game's first backend. The game stays fully playable as a **guest**: signing in only adds features (progress that follows the player across devices, word history).

- **Database**: Postgres, provisioned as Neon through the Vercel Marketplace on the existing Vercel project. Schema and migrations are Drizzle, kept in the repo.
- **Auth**: Better Auth, OAuth only (Google, GitHub, Discord), no passwords. Users, sessions and linked provider accounts are rows in our own database, not in a hosted auth service. A provider joins an existing account when it reports the same verified email, or when a signed-in player links it from the account menu. Linking a provider that already has its own account is refused rather than merging the two users.
- **Guest data** (superseded by ADR 0008: guests keep nothing and there is no guest merge): guests keep using localStorage. While signed in, any guest progress in the browser is merged into the account and then deleted from the browser: a guest best score only fills a minigame the account has no score for, so an account best is never replaced (a shared browser can't overwrite it); word history is added. The account is the source of truth while signed in, and nothing is written to the browser. After signing out, the browser tracks guest progress again from zero.

## Why

Vercel may not be the long-term host. Plain Postgres plus a library that stores auth in our own tables means leaving Vercel is a connection-string change and a data dump, not an auth migration. Hosted auth (Clerk) and Supabase auth were rejected for that lock-in, and because drop-in auth widgets clash with the pixel style; the sign-in screens are ours.


## Update: the session is read on the server (#248)

Pages read the session on the server, in the Suspense hole that renders each screen, and pass the account's data down from there (ADR 0018). The browser's Better Auth client is kept for signing in, linking a provider, signing out and deleting the account.

## Update: the mobile app signs in through Better Auth's Expo plugin (#505)

The mobile app signs in through Better Auth's Expo plugin and calls API routes that wrap the server actions' functions. The server adds the plugin (`@better-auth/expo`) and trusts the app's `fluencyarcade://` scheme; it keeps cookie sessions, and the app's plugin keeps the cookie in the device's secure store and sends it with each call, so there is no token or session code of our own. The OAuth callback stays the web's `/api/auth/...` route, so the providers' settings don't change. The app can't call server actions, so each write or read it needs is a route handler under `src/app/api` that calls the same function as the web's server action (README: Mobile app lists them); the web keeps its server actions. Changing the username, linking a provider and deleting the account stay on the web until the store release (#507).

## Update: Sign in with Apple (#660)

Apple is the fourth provider, after Google, GitHub and Discord, on the web's sign-in panel, the account page's sign-in methods and the mobile app's sign-in screen. Unlike the others, its buttons on today's site show only when `APPLE_CLIENT_ID` and `APPLE_CLIENT_SECRET` are set, because Apple accepts only HTTPS return URLs and local dev and the browser tests have no keys. The app and the new website (#1547) always show it: they can tell only through an extra route, and live they reach only a server that has the keys. Same verified email joins the same account as with the others; a player who hides their email behind Apple's relay address gets a new account and can link it from the account page. The client secret is a JWT signed with the Apple key, which Apple caps at 6 months, so it is made by hand and renewed twice a year (README: Accounts) rather than signed by our code. Apple returns with a form POST from `https://appleid.apple.com`, which the server trusts. In the app, Apple and Google sign in natively with Better Auth's ID-token flow (#1100): on iPhone, Apple's own button opens Apple's native sheet (`expo-apple-authentication`), and on both platforms Google's own button opens Google's native account picker (`@react-native-google-signin/google-signin`). The app sends the provider's ID token, and the server verifies it and makes the same session as the browser flow: Apple's against the app's bundle id (`appBundleIdentifier`), Google's against the web client id, which the app's tokens are issued for. Android has no native Sign in with Apple, so Apple there stays the browser sheet.

## Update: email and password (#699)

Players can also make an account with an email and a password (Better Auth's own email and password, at least 8 characters), on the web's sign-in panel and the mobile app's sign-in screen, next to the providers. This replaces "no passwords" above.

- **The email is confirmed before the first sign-in** (`requireEmailVerification`): the confirm link signs in and opens the hub, and signing in before confirming sends it again. Otherwise someone could claim another person's email and then be joined to their Google account when they sign in with it; Better Auth also refuses to join a provider to an account whose email isn't confirmed.
- **Nobody learns which emails have an account.** A sign-up with an email that has one answers like any other ("check your email"), and its owner gets an email saying to sign in the way they did before or to add a password with FORGOT PASSWORD?. FORGOT PASSWORD? always says a link was sent.
- **A reset adds a password** to an account that had none, so an account made with Google can add email and password. Better Auth's reset makes no session: after saving, the player signs in with the new password.
- **Emails are sent by Resend**, from `hello@fluencyarcade.com`, plain English text with one link (ADR 0023). Without `RESEND_API_KEY` the server logs the link instead, so tests, CI and demos never send real email.
- New accounts are named "Player", so the username made from the name (#364) never shows part of an email.

## Update: Google, Apple and email and password only (#1106)

2026-12-20: sign-in offers three methods, Google, Apple and email and password, on the web and in the mobile app; GitHub and Discord are removed. Their `account` rows stay in the database, unread (`linkedMethods` skips providers not in `PROVIDERS`), so nothing is migrated. A player who had only GitHub or Discord gets back in with FORGOT PASSWORD?, which adds a password to their account, or with Google or Apple on the same verified email, which joins it. The sign-in screens show the provider buttons together first, then the "or" line and the email and password form.

## Update: the server code is a package, and the API an app of its own (#1520)

2026-12-28: the database, Better Auth's setup, the emails and the API's routes moved to `packages/server`, and `apps/api` serves them on Cloudflare Workers, not live yet (ADR 0046). Until it is, today's site answers `/api` with the same code. Both use one database and one `BETTER_AUTH_SECRET`, so an account, its password and its session hold on either. Better Auth counts repeated sign-in tries by the visitor's address: `x-forwarded-for` on Vercel, `cf-connecting-ip` on Cloudflare, which `apps/api` names. The limit is on by itself only under Next.js, so `apps/api` turns it on in code, and refuses every request when it has no `BETTER_AUTH_SECRET` (ADR 0046).

## Update: one sign-in for all our sites (#1521)

2026-12-28: with a parent domain set (`AUTH_COOKIE_DOMAIN`), the session's cookies cover every site under it, so a player signed in on `www` is signed in on `play`, and signing out of one signs out of both (Better Auth's `crossSubDomainCookies`). The other sites' addresses go in Better Auth's own `BETTER_AUTH_TRUSTED_ORIGINS`; any other is refused. With neither set (today's site, local development) nothing changes.

**The shared cookies have names of their own** (`better-auth.session_token_shared`, `better-auth.session_data_shared`), so turning the setting on signs everyone out once, installed phone apps included (Matt). A browser signed in before keeps the older cookie, for `www` only. Under one name it would send both, and the server can't tell which is which: `www` could be one account and `play` another, or a player could stay signed in after signing out. The older cookies are never read, and run out by themselves within a week. A server that reads sessions for the same sites needs the same setting.

**Each change of the setting, on or off, comes with a new `BETTER_AUTH_SECRET` on every server.** Signing out with it on ends the shared session, not the older one, so without a new secret a server with it off would still take the older cookie, and bring back a player who had signed out. Everyone signs in once more at the change anyway, and passwords keep working. Go back by changing the settings, never by restoring an old deployment, which may bring the old secret back with it.

## Update: signing in on the new website (#1547)

2026-12-29: the new website has the sign-in panel, the account page and the new password's page too, asking `/api` on its own address (ADR 0044). The panel and the account page are shared by both websites (`packages/web-ui`).
