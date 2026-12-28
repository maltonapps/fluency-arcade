/** The website's PLAY links (#1525): which course and game they open. */
import { isPackId } from "../packs/index.ts";
import {
  type GameId,
  gameOfSlug,
  GRAMMAR_PARAM,
  isGameId,
} from "./gamePaths.ts";

/** What a PLAY link asks for; null for each part it leaves out or that isn't known. */
export interface PlayLink {
  /** The language pack's id. */
  course: string | null;
  game: GameId | null;
  /** A grammar item's id, for Avalanche run. The game drops one its pack doesn't offer (`playedGrammar`). */
  grammar: string | null;
}

/** Reads `?course=<course>&game=<game>&grammar=<id>`. The game is its slug, as in the website's addresses, or its id. */
export function readPlayLink(query: string): PlayLink {
  const params = new URLSearchParams(query);
  const course = params.get("course");
  const game = params.get("game") ?? "";

  return {
    course: isPackId(course) ? course : null,
    game: isGameId(game) ? game : (gameOfSlug(game) ?? null),
    grammar: params.get(GRAMMAR_PARAM) || null,
  };
}
