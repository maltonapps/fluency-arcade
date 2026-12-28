import { premiumHref } from "@fluency-arcade/core/features/premium/premiumBack";
import Link from "next/link";

import { progressHref } from "@fluency-arcade/web-ui/features/progress-page/progressUrl.ts";
import type { WordbookSite } from "@fluency-arcade/web-ui/features/wordbook/wordbookSite.ts";
import { wordStatsPath } from "@fluency-arcade/web-ui/features/wordbook/wordStatsPageUrl.ts";

import { PractiseLink } from "./PractiseLink";
import { Row } from "./Row";
import { WordbookLink } from "./WordbookLink";

/** This site's parts of the Wordbook. */
export const webWordbook: WordbookSite = {
  Link,
  PlaceLink: WordbookLink,
  Row,
  PractiseLink,
  galleryHref: "/wordbook/gallery",
  progressHref: progressHref("4w"),
  arcadeHref: "/arcade",
  lessonsHref: "/study/lessons",
  wordHref: wordStatsPath,
  premiumHref,
};
