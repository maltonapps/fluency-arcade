# The game app in a browser is the mobile app, built for the web

The games and the account's screens were written twice, once for the website and once for the mobile app. The mobile app now also builds for browsers (#1525, Matt, 2026-12-28), so one app is the game on phones and on the web, and a trial of Avalanche run showed it looks and plays like today's website. Avalanche run was the first game laid out for a desktop, then Word Strike, Gap Guard and Multiple choice (#1534), the hub, account menu, arcade list and language step (#1535), the level check and learn to read (#1536), lessons and flashcards (#1540), and the daily and TRAINING (#1538); every other screen opens at phone width in the middle of the window until its own turn.

**Expo's own web support, as plain files.** `expo export --platform web` with React Native Web, Expo Router and Metro, all at the versions Expo's installer picks. `web.output` is `single`: one `index.html` for every address, with no server of its own. Expo splits the code by screen.

**A web difference is a `.web.ts` file** beside the phone's, with the same exports, so the phone build never carries browser code and a shared file never asks which platform it is on. Desktop sizes come from one small helper (`lib/WideScreen.web.tsx`, `lib/wideSize.ts`), which gives a screen its scale in a wide window and nothing on a phone.

**Signing in is required, with the session only in its cookie.** The browser build uses Better Auth's web client, not the Expo plugin, which would keep the session in page storage where any script can read it. The cookie is `httpOnly` and the app calls the API at `/api` on its own address, so the browser sends it and no cross-site rules are needed. In development and in the browser tests, Metro passes `/api` on to the website.

**The Wordbook, Progress and the legal pages stay on the website.** Links to them leave the app for `EXPO_PUBLIC_SITE_URL`.

**A first load near the website's.** About 0.9 MB before START works, from about 2.0 MB in the trial: one interface language is read at a time, the words font is split into the parts Google Fonts splits Jua into (ADR 0003), and Sentry is read after the app, without replays or its feedback form.

**Tested on its own.** `e2e/game-app/` plays it in desktop Chromium and WebKit, on pull requests that change what it is made of (`.github/workflows/game-app.yml`).

**Rejected.** `react-native-web` screens inside the Next.js app: two routers and two builds of the same screens. A bearer token in page storage. Playing without an account: the mobile app has no guests, and this is the same app.
