import { GRAMMAR_PARAM } from "@fluency-arcade/core/game/gamePaths";
import { readPlayLink } from "@fluency-arcade/core/game/playLink";
import type { Href } from "expo-router";
import { useEffect, useState } from "react";

import { arcadeRoute } from "@/features/arcade/arcadeCards";
import { saveSetting } from "@/features/settings/deviceSettings";
import type { StoredSettings } from "@/features/settings/storedSettings";
import {
  APP_ARCADE_GAMES,
  type AppArcadeGame,
} from "@/game/minigames/mobileMinigames";

/**
 * The website's PLAY link this page was opened with (`readPlayLink`), read
 * once as it loads: signing in first leaves its address. Only the first
 * screen's address names a game; the website's links to other screens name
 * the course alone (#1548).
 */
const { pathname, search } = window.location;
const query = pathname === "/" ? search : "";
const link = readPlayLink(query);
const { course } = readPlayLink(search);
const game = APP_ARCADE_GAMES.find((id) => id === link.game);

/** Whether the link's game is still to be opened: once, so BACK from it goes on to the app. */
let waiting = game !== undefined;

/** The PLAY link's query, for a sign-in that leaves the page and comes back to it; "" once its game has opened. */
export const playLinkQuery = () => (waiting ? query : "");

/** The settings the app opens with: as stored, in the link's course. */
export function openedWith(stored: StoredSettings): StoredSettings {
  if (course === null || course === stored.packId) {
    return stored;
  }

  void saveSetting("packId", course);

  return { ...stored, packId: course };
}

/** Where a game is, on the link's grammar point if it has one. */
function linkedRoute(id: AppArcadeGame): Href {
  const route = arcadeRoute(id);

  return link.grammar === null
    ? route
    : `${route}?${GRAMMAR_PARAM}=${encodeURIComponent(link.grammar)}`;
}

/** Where the link's game is, the first time the first screen shows; null after, and for a link with none the app has. */
export function useLinkedGame(): Href | null {
  const [opens] = useState(() =>
    waiting && game !== undefined ? linkedRoute(game) : null,
  );

  useEffect(() => {
    waiting = false;
  }, []);

  return opens;
}
