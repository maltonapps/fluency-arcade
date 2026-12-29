# The new website is React Router on Cloudflare, and shares web-ui

Fluency Arcade is leaving Next.js and Vercel (#1516, Matt, 2026-12-28). The public pages move first, to `apps/site`: React Router 8 on a Cloudflare Worker (#1523). Today's site stays live, unchanged, until the switch, so for a while two websites show the same pages.

**One more shared package.** `packages/web-ui` (`@fluency-arcade/web-ui`) holds the React parts, styles and page rules both websites use: the Learn screens, the text of the legal pages, `globals.css`, tagged text (`LangSpan`), the search texts (`lib/seo.ts`). It imports neither Next.js nor React Router; its ESLint config enforces it. It also has the shared controls, the sound effects, the Progress page's parts (#1548) and the Wordbook's (#1549). What each site does its own way (links, PLAY, where rounds are) is passed in as a `LearnSite`, a `ProgressSite` or a `WordbookSite`. Core stays plain TypeScript (ADR 0025): these parts need React, the DOM's CSS or `Intl` services the phone app's engine lacks. Imports name the file with its extension, as the package holds `.ts`, `.tsx` and `.css` files.

**Public pages are files.** Every page is built ahead of time (React Router's `prerender`) and served as a file. The Worker answers only `robots.txt`, whose answer depends on the address asked, and unknown addresses. `html_handling: drop-trailing-slash` keeps today's addresses.

**No JavaScript on them.** They only have links, so the document leaves out React Router's `<Scripts />`, its documented way to serve plain HTML. A page then carries only its own text, and none of the packs. A signed-in page's route asks for it (`handle.scripts`, read in `root.tsx`).

**The legal pages are in English for everyone**, as today: they are outside a course, so nothing about the visitor is read, and one file each is enough. `OPERATOR_NAME` and `OPERATOR_EMAIL` are read when the site is built; every build fails without them, as any build can go live.

**Sharing images are committed files**, one for each interface language (`apps/site/public/share/`), drawn once by today's image route: Cloudflare documents no equivalent of it, and the picture rarely changes (#1524).

**One copy, until the switch.** The page frame and top bar styles of the legal pages (`apps/site/src/components/screen.module.css`) are copied from today's site, not shared through web-ui: sharing them made Next.js merge its CSS files differently, and today's hub load 11 KB more (#1524). The same goes for the sound button's classes, which each site passes to the shared `SoundToggle` (#1548).

**PLAY is a link to the game app**, with the player's pick in its query: `https://play.fluencyarcade.com/?course=ko-en&game=avalanche-run&grammar=<id>`. `playUrl` writes it; the game app will read it (#1525). Both addresses are `vars` in `apps/site/wrangler.jsonc`.

**Signed-in pages read the API as the visitor** (#1548). Such a page's loader runs on the Worker and asks the API's Worker by the website's own entrance, a service binding that passes on the visitor's address (ADR 0046, #1521), so the API's Worker is deployed first. Local development and the tests set `API_URL` instead, an address to ask. It sends the visitor's session cookies and none of their others, one `accountApi` per request that keeps nothing. The site never reaches the database. The loader waits only for who is signed in, and for a free account what is locked, then sends each slow read as a promise: its part shows its skeleton, then itself, or the load-failed line with TRY AGAIN. The Worker marks everything it renders `private, no-store` (`privately`), so no cache keeps it. Where premium, the daily, the language step and rounds are in the game app is in one file, `gameApp.ts`. `?course=` picks the course and is remembered in today's course cookie.

**The Wordbook is read once and filtered in the browser** (#1549). The loader reads the whole Wordbook, starting beside who is signed in, and takes every answer time out before it leaves the Worker (`withoutTimes`). It waits for the list instead of streaming it behind a skeleton: React Router puts the scroll back once, as the document arrives, so coming back to a scrolled list needs the list in it. The search, the filters, the shown rows and the open row (`?open=`) are all in the address, and `shouldRevalidate` skips the read when only they change; another course and TRY AGAIN read it again. A row's stats come from `/wordbook/stats`, a route with no page, read as the visitor too; the row the address opens comes with the page, so nothing moves. Until the new website has the gallery and the word stats pages, `todayUrl` links to today's.

**The signed-in pages share a layout** (`routes/account.tsx`, #1549), which reads the course, its language and the game app's address apart from the page. A page whose own read gets no answer, as with no connection, shows its `ErrorBoundary`: its top bar, in the course's language, over the load-failed line with TRY AGAIN.

**Signing in happens on the website, over the page the visitor is on** (#1547). The panel, the account menu and the account page are today's, in `packages/web-ui`; each site hands them its links and return addresses (`accountSite.ts`). The browser asks Better Auth at `/api` on the website's own address, so the session's cookie is the website's own and no script can read it: live, Cloudflare must send `/api/*` there to the API's Worker, and in development Vite passes it on. The API must trust the website's address (`BETTER_AUTH_TRUSTED_ORIGINS`), and refuses any other as the page to come back to. After signing in the page is loaded again. An open page asks who is signed in when it comes back to the front, and reads itself again when that changed, so signing out in one tab empties the others. A change to the account is refused when another account has signed in since the page was read. Where a visitor lands with no page to go back to is `landingPath` (`landing.ts`): the Wordbook until the home page is built. Until then `/` answers only the reset email's link.

**The two sites are compared on CI** (`website.yml`): the head tags, text and sitemap of every page the new one has, both built from the same commit. The comparison goes when today's site does.

## Considered options

- **Copying the Learn components into the new app.** Rejected: two copies drift while both sites are live.
- **Putting them in core.** Rejected: the phone app also runs core, and it has no React DOM or CSS.
- **Importing them from `apps/web`.** Rejected: an app never imports another, and `apps/web` goes away.
- **Fonts from a package or Google's servers.** Rejected: the files `next/font` already serves look exactly as today, and visitors' addresses aren't sent to Google.
