import type { ArcadeGame } from "@fluency-arcade/core/features/arcade/arcadeGames";

import a from "./arcadeArt.module.css";

/** Each game's place in the card art sheet (`cards.png`). */
const PLACES = {
  wordbies: a.artWordbies,
  "typing-race": a.artAvalanche,
  listening: a.artDance,
  numbers: a.artTicket,
  "letter-soup": a.artSoup,
  "red-pen": a.artPen,
  "road-signs": a.artSigns,
} satisfies Record<ArcadeGame, string>;

/** The classes that draw a game's picture: on its ARCADE card and its language game pages (#895). */
export const arcadeArt = (game: ArcadeGame) => `${a.art} ${PLACES[game]}`;
