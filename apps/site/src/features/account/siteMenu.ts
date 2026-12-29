import type { MenuSite } from "@fluency-arcade/web-ui/features/account/accountSite.ts";

import { withCourse } from "./courseLink";
import { dailyUrl, type GameApp, languageUrl } from "./gameApp";
import { SiteLink } from "./SiteLink";

/** Where the account menu leads: the account page here, the rest in the game app. */
export const siteMenu = (app: GameApp, asked: string | null): MenuSite => ({
  Link: SiteLink,
  dailyHref: dailyUrl(app),
  languageHref: languageUrl(app),
  accountHref: withCourse("/account", asked),
});

/** The menu's figures in a course (`routes/menuStats.ts`). */
export const menuStatsPath = (packId: string) =>
  withCourse("/account/menu", packId);
