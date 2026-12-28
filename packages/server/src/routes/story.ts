import { isPackId } from "@fluency-arcade/core/packs/index";

import { readStory } from "@/features/story/server/data/storyProgress";
import { storyGet } from "@/features/story/server/storyGet";
import { currentUserId } from "@/server/auth";

/**
 * The signed-in account's story mode in one pack, for the mobile app (#782):
 * the scenes it has cleared, as the web reads them with each page, and its
 * scenes' word notes. A story game is recorded through `POST /api/duels`,
 * the web's own write.
 */
export const GET = storyGet({ currentUserId, isPackId, readStory });
