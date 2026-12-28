import type { ArcadeGame } from "@fluency-arcade/core/features/arcade/arcadeGames";
import type { PackShell } from "@fluency-arcade/core/packs/types";

import { packVars } from "../../components/packVars.ts";
import { PublicBrand } from "../../components/PublicBrand.tsx";
import { LearnArcade } from "./LearnArcade.tsx";
import { LearnFooter } from "./LearnFooter.tsx";
import { LearnGames } from "./LearnGames.tsx";
import { LearnGrammar } from "./LearnGrammar.tsx";
import { LearnHero } from "./LearnHero.tsx";
import { type LearnContent } from "./learnPage.ts";
import { LearnPlay } from "./LearnPlay.tsx";
import type { LearnSite } from "./learnSite.ts";
import { LearnWords } from "./LearnWords.tsx";

import l from "./learn.module.css";

/**
 * A language pack's public page (`/learn/korean`; board round 28, option A
 * Hero): the language's own name, what the pack holds, one card per
 * minigame with a real item, a link to each of its arcade games' pages
 * (#895), words by difficulty, grammar points, and PLAY.
 * Shown by both websites; everything on it comes from the pack, in its
 * base language.
 */
export function LearnScreen({
  site,
  packId,
  pack,
  content,
  arcade,
}: {
  site: LearnSite;
  packId: string;
  pack: PackShell;
  content: LearnContent;
  arcade: readonly ArcadeGame[];
}) {
  const { t, Link } = site;

  return (
    <div className={l.page} style={packVars(pack)}>
      <header className={l.bar}>
        <PublicBrand t={t} Link={Link} />
        <span className={l.free}>{t("learn.free")}</span>
      </header>

      <main className={l.main}>
        <LearnHero
          site={site}
          packId={packId}
          pack={pack}
          counts={content.counts}
        />
        <LearnGames site={site} games={content.games} />
        <LearnArcade site={site} course={pack.meta} games={arcade} />
        <LearnWords site={site} difficulties={content.difficulties} />
        <LearnGrammar
          site={site}
          packId={packId}
          grammar={content.grammar}
          count={content.counts.grammar}
        />
        <div className={l.closing}>
          <LearnPlay site={site} packId={packId} size="closing" />
        </div>
      </main>

      <LearnFooter site={site} packId={packId} pack={pack} />
    </div>
  );
}
