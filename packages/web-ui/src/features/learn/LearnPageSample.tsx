import type { PageSample } from "./learnGamePage.ts";
import { LearnPen } from "./LearnPen.tsx";
import { LearnSigns } from "./LearnSigns.tsx";
import type { LearnSite } from "./learnSite.ts";
import { LearnSoup } from "./LearnSoup.tsx";
import { LearnTickets } from "./LearnTickets.tsx";
import { LearnWords } from "./LearnWords.tsx";

/** A language game page's real items from the pack, drawn as its game shows them. */
export function LearnPageSample({
  site,
  sample,
}: {
  site: LearnSite;
  sample: PageSample;
}) {
  switch (sample.kind) {
    case "tickets":
      return <LearnTickets site={site} samples={sample.samples} />;
    case "soup":
      return <LearnSoup site={site} samples={sample.samples} />;
    case "pen":
      return <LearnPen site={site} sample={sample.sample} />;
    case "signs":
      return <LearnSigns site={site} sample={sample.sample} />;
    case "words":
      return <LearnWords site={site} difficulties={sample.difficulties} />;
  }
}
