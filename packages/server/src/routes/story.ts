import { isPackId } from "@fluency-arcade/core/packs/index";

import { currentUserId } from "../auth.ts";
import { readStory } from "../features/story/data/storyProgress.ts";
import { storyGet } from "../features/story/storyGet.ts";

/**
 * The signed-in account's story mode in one pack, for the mobile app (#782):
 * the scenes it has cleared, as the web reads them with each page, and its
 * scenes' word notes. A story game is recorded through `POST /api/duels`,
 * the web's own write.
 */
export const GET = storyGet({ currentUserId, isPackId, readStory });
