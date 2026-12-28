import type { ArcadeGame } from "@fluency-arcade/core/features/arcade/arcadeGames";
import { GAME_SLUGS } from "@fluency-arcade/core/game/gamePaths";

/** The game app's address with what the player picked: a course, and a game or a grammar point of it. */
export function playUrl(
  appUrl: string,
  {
    packId,
    game,
    grammarId,
  }: { packId: string; game?: ArcadeGame; grammarId?: string },
): string {
  const url = new URL(appUrl);

  url.searchParams.set("course", packId);

  if (game) {
    url.searchParams.set("game", GAME_SLUGS[game]);
  }

  if (grammarId) {
    url.searchParams.set("grammar", grammarId);
  }

  return url.href;
}
