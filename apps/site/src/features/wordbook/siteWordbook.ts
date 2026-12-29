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
import { Row } from "./Row";
import {
  GALLERY_PATH,
  PageLink,
  PlaceLink,
  PractiseLink,
} from "./WordbookLinks";

/** This site's parts of the Wordbook, for a page of `app`'s course. */
export const siteWordbook = ({
  app,
  asked,
}: {
  app: GameApp;
  /** The course the page's address names. */
  asked: string | null;
}): WordbookSite => ({
  Link: PageLink,
  PlaceLink,
  Row,
  PractiseLink,
  galleryHref: withCourse(GALLERY_PATH, asked),
  progressHref: withCourse(progressHref("4w"), asked),
  arcadeHref: arcadeUrl(app),
  lessonsHref: lessonsUrl(app),
  wordHref: (itemId, list) => withCourse(wordStatsPath(itemId, list), asked),
  premiumHref: (from) => premiumUrl(app, withCourse(from, asked)),
});
