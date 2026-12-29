/** Where the signed-in pages lead in the game app: its accounts, its premium screen, its rounds and its lessons. */
import type { practiseLink } from "@fluency-arcade/core/features/wordbook/practise";
import type { WeakWayKind } from "@fluency-arcade/core/features/wordbook/weakWay";

import type { Practice } from "@fluency-arcade/web-ui/features/progress-page/progressSite.ts";

/** The game app, and the course to open it in. */
export interface GameApp {
  appUrl: string;
  packId: string;
}

function screenUrl(
  { appUrl, packId }: GameApp,
  path: string,
  params: Record<string, string> = {},
) {
  const url = new URL(path, appUrl);

  url.search = new URLSearchParams({ ...params, course: packId }).toString();

  return url.href;
}

/** Signing in and the account page: the one place that says where accounts live, until #1547 settles it. */
export const accountUrl = (app: GameApp, page: "signIn" | "account") =>
  screenUrl(app, page === "signIn" ? "/sign-in" : "/account");

export const premiumUrl = (app: GameApp) => screenUrl(app, "/premium");

/** Its first screen, where BACK leads from a page with nothing before it. */
export const homeUrl = (app: GameApp) => screenUrl(app, "/");

export const arcadeUrl = (app: GameApp) => screenUrl(app, "/arcade");

export const lessonsUrl = (app: GameApp) => screenUrl(app, "/study/lessons");

/** The Wordbook's PRACTISE: study mode on the deck, with the DIRECTION it hands over (`useAskedChoices` in the game app). */
export const practiseUrl = (
  app: GameApp,
  { deck, handOff }: ReturnType<typeof practiseLink>,
) =>
  screenUrl(app, "/study/session", {
    deck,
    ...(handOff && { both: handOff.both }),
    ...(handOff?.direction && { direction: handOff.direction }),
  });

/** The game app's screen for each weak way, with the setting that practises it. */
const WAYS: Record<WeakWayKind, [string, Record<string, string>?]> = {
  toTarget: ["/wordbies", { direction: "toTarget" }],
  toBase: ["/wordbies", { direction: "toBase" }],
  gap: ["/study/session", { type: "gap-guard" }],
  listening: ["/play/listening"],
  typing: ["/wordbies", { difficulty: "normal" }],
};

/** Where a finding of the Progress page is practised. */
export const practiceUrl = (app: GameApp, practice: Practice) =>
  "way" in practice
    ? screenUrl(app, ...WAYS[practice.way])
    : screenUrl(app, "/study/session", practice);
