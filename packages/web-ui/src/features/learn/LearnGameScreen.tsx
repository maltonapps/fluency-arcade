import type { ArcadeGame } from "@fluency-arcade/core/features/arcade/arcadeGames";
import { modeName } from "@fluency-arcade/core/game/modeName";
import type { PackShell } from "@fluency-arcade/core/packs/types";

import { packVars } from "../../components/packVars.ts";
import { PublicBrand } from "../../components/PublicBrand.tsx";
import { arcadeArt } from "../arcade/arcadeArt.ts";
import { LearnFooter } from "./LearnFooter.tsx";
import type { PageSample } from "./learnGamePage.ts";
import { learnPath } from "./learnPage.ts";
import { LearnPageSample } from "./LearnPageSample.tsx";
import { LearnPlay } from "./LearnPlay.tsx";
import type { LearnSite } from "./learnSite.ts";

import l from "./learn.module.css";
import g from "./learnGame.module.css";

/**
 * A language game page (`/learn/korean/dance-off`, #895), in the language
 * page's look: the language linking back to its page, the game's name, what
 * it is in that language, its ARCADE card art and PLAY, then `sample` (real
 * items from the pack) and PLAY again, in the pack's base language.
 * Shown by both websites.
 */
export function LearnGameScreen({
  site,
  packId,
  pack,
  game,
  sample,
}: {
  site: LearnSite;
  packId: string;
  pack: PackShell;
  game: ArcadeGame;
  sample: PageSample;
}) {
  const { t, Link } = site;
  const { target, base } = pack.meta;

  return (
    <div className={l.page} style={packVars(pack)}>
      <header className={l.bar}>
        <PublicBrand t={t} Link={Link} />
        <span className={l.free}>{t("learn.free")}</span>
      </header>

      <main className={l.main}>
        <section className={l.hero}>
          <Link
            href={learnPath(pack.meta)}
            className={`${l.eyebrow} ${g.eyebrowLink}`}
          >
            {t("learn.eyebrow", {
              language: target.name.toUpperCase(),
              base: base.name.toUpperCase(),
            })}
          </Link>
          <h1 className={g.title}>{modeName(t, game).toUpperCase()}</h1>
          <p className={l.lead}>
            {t(`learn.gameLeads.${game}`, { language: target.name })}
          </p>
          <span className={`${arcadeArt(game)} ${g.heroArt}`} />
          <LearnPlay site={site} packId={packId} game={game} size="hero" />
        </section>
        <LearnPageSample site={site} sample={sample} />
        <div className={l.closing}>
          <LearnPlay site={site} packId={packId} game={game} size="closing" />
        </div>
      </main>

      <LearnFooter site={site} packId={packId} pack={pack} />
    </div>
  );
}
