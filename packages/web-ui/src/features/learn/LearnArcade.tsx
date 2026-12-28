import type { ArcadeGame } from "@fluency-arcade/core/features/arcade/arcadeGames";
import { modeName } from "@fluency-arcade/core/game/modeName";

import { arcadeArt } from "../arcade/arcadeArt.ts";
import { learnGamePath } from "./learnGamePage.ts";
import { CARD_TONES } from "./LearnGames.tsx";
import type { LearnCourse } from "./learnPage.ts";
import type { LearnSite } from "./learnSite.ts";

import l from "./learn.module.css";
import g from "./learnGame.module.css";

/** The language page's ARCADE list (#895): one link per game page, with its ARCADE card's art and line. */
export function LearnArcade({
  site,
  course,
  games,
}: {
  site: LearnSite;
  course: LearnCourse;
  games: readonly ArcadeGame[];
}) {
  const { t, Link } = site;

  return (
    <section className={l.section} aria-labelledby="learn-arcade">
      <h2 id="learn-arcade" className={l.heading}>
        {t("learn.arcadeHeading")}
      </h2>
      <ul className={`${l.games} ${l.wrapGames}`}>
        {games.map((game, i) => (
          <li key={game} className={g.arcadeItem}>
            <Link
              href={learnGamePath(course, game)}
              className={`${l.game} ${g.arcadeLink} ${CARD_TONES[i % CARD_TONES.length]}`}
            >
              <span className={`${arcadeArt(game)} ${g.arcadeArt}`} />
              <span className={l.gameText}>
                <span className={l.gameName}>
                  {modeName(t, game).toUpperCase()}
                </span>
                <span className={l.gameLine}>
                  {t(`arcadePage.lines.${game}`)}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
