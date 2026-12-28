# The new website is React Router on Cloudflare, and shares web-ui

Fluency Arcade is leaving Next.js and Vercel (#1516, Matt, 2026-12-28). The public pages move first, to `apps/site`: React Router 8 on a Cloudflare Worker (#1523). Today's site stays live, unchanged, until the switch, so for a while two websites show the same pages.

**One more shared package.** `packages/web-ui` (`@fluency-arcade/web-ui`) holds the React parts, styles and page rules both websites use: the Learn screens, the text of the legal pages, `globals.css`, tagged text (`LangSpan`), the search texts (`lib/seo.ts`). It imports neither Next.js nor React Router; its ESLint config enforces it. What each site does its own way (links, PLAY) is passed in as a `LearnSite`. Core stays plain TypeScript (ADR 0025): these parts need React, the DOM's CSS or `Intl` services the phone app's engine lacks. Imports name the file with its extension, as the package holds `.ts`, `.tsx` and `.css` files.

**Public pages are files.** Every page is built ahead of time (React Router's `prerender`) and served as a file. The Worker answers only `robots.txt`, whose answer depends on the address asked, and unknown addresses. `html_handling: drop-trailing-slash` keeps today's addresses.

**No JavaScript on them.** They only have links, so the document leaves out React Router's `<Scripts />`, its documented way to serve plain HTML. A page then carries only its own text, and none of the packs. A page that needs JavaScript (Progress, the Wordbook) adds it when it is built.

**The legal pages are in English for everyone**, as today: they are outside a course, so nothing about the visitor is read, and one file each is enough. `OPERATOR_NAME` and `OPERATOR_EMAIL` are read when the site is built; every build fails without them, as any build can go live.

**Sharing images are committed files**, one for each interface language (`apps/site/public/share/`), drawn once by today's image route: Cloudflare documents no equivalent of it, and the picture rarely changes (#1524).

**One copy, until the switch.** The page frame and top bar styles of the legal pages (`apps/site/src/components/screen.module.css`) are copied from today's site, not shared through web-ui: sharing them made Next.js merge its CSS files differently, and today's hub load 11 KB more (#1524).

**PLAY is a link to the game app**, with the player's pick in its query: `https://play.fluencyarcade.com/?course=ko-en&game=avalanche-run&grammar=<id>`. `playUrl` writes it; the game app will read it (#1525). Both addresses are `vars` in `apps/site/wrangler.jsonc`.

**The two sites are compared on CI** (`website.yml`): the head tags, text and sitemap of every page the new one has, both built from the same commit. The comparison goes when today's site does.

## Considered options

- **Copying the Learn components into the new app.** Rejected: two copies drift while both sites are live.
- **Putting them in core.** Rejected: the phone app also runs core, and it has no React DOM or CSS.
- **Importing them from `apps/web`.** Rejected: an app never imports another, and `apps/web` goes away.
- **Fonts from a package or Google's servers.** Rejected: the files `next/font` already serves look exactly as today, and visitors' addresses aren't sent to Google.
