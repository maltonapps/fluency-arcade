import type { Topic } from "@fluency-arcade/core/packs/topics";

import type { SiteLink } from "../progress-page/progressSite.ts";

/** What a website gives the gallery it shows. */
export interface GallerySite {
  /** A link to another page. */
  Link: SiteLink;
  /** Study mode on a topic. */
  studyHref: (topic: Topic) => string;
}
