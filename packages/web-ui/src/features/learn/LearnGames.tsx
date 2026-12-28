import { LearnGameSample } from "./LearnGameSample.tsx";
import type { GameSample } from "./learnPage.ts";
import type { LearnSite } from "./learnSite.ts";

import l from "./learn.module.css";

/** Each card's colour, in turn (board A, Hero); the ARCADE list's too. */
export const CARD_TONES = [l.toneAccent, l.tonePlayer, l.toneRival];

/** The learn page's minigame cards, each with a real item from the pack. */
export function LearnGames({
  site,
  games,
}: {
  site: LearnSite;
  games: GameSample[];
}) {
  const { t } = site;

  return (
    <section
      className={`${l.section} ${l.gamesSection}`}
      aria-labelledby="learn-games"
    >
      <h2 id="learn-games" className={l.heading}>
        {t("learn.games", { n: games.length })}
      </h2>
      <ul className={l.games}>
        {games.map((game, i) => (
          <li
            key={game.id}
            className={`${l.game} ${CARD_TONES[i % CARD_TONES.length]}`}
          >
            <span className={l.gameText}>
              <span className={l.gameName}>
                {t(`modes.${game.id}`).toUpperCase()}
              </span>
              <span className={l.gameLine}>
                {t(`learn.gameLines.${game.id}`)}
              </span>
            </span>
            <LearnGameSample site={site} sample={game} />
          </li>
        ))}
      </ul>
    </section>
  );
}
