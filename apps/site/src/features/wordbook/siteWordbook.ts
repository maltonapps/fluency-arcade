import { progressHref } from "@fluency-arcade/web-ui/features/progress-page/progressUrl.ts";
import type { WordbookSite } from "@fluency-arcade/web-ui/features/wordbook/wordbookSite.ts";
import { wordStatsPath } from "@fluency-arcade/web-ui/features/wordbook/wordStatsPageUrl.ts";

import { withCourse } from "../account/courseLink";
import {
  arcadeUrl,
  type GameApp,
  lessonsUrl,
  premiumUrl,
} from "../account/gameApp";
import { todayUrl } from "../account/todaySite";
import { Row } from "./Row";
import { PageLink, PlaceLink, PractiseLink } from "./WordbookLinks";

/** This site's parts of the Wordbook, for a page of `app`'s course; `siteUrl` is today's site. */
export const siteWordbook = ({
  app,
  siteUrl,
  asked,
}: {
  app: GameApp;
  siteUrl: string;
  /** The course the page's address names. */
  asked: string | null;
}): WordbookSite => ({
  Link: PageLink,
  PlaceLink,
  Row,
  PractiseLink,
  galleryHref: todayUrl(siteUrl, "/wordbook/gallery"),
  progressHref: withCourse(progressHref("4w"), asked),
  arcadeHref: arcadeUrl(app),
  lessonsHref: lessonsUrl(app),
  wordHref: (itemId, list) => todayUrl(siteUrl, wordStatsPath(itemId, list)),
  premiumHref: (from) => premiumUrl(app, withCourse(from, asked)),
});
