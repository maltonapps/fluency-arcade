import { currentUserId } from "../auth.ts";
import { readFocusStudyDeck } from "../features/study/data/focusDeck.ts";
import { readStudyShelf } from "../features/study/data/studyShelf.ts";
import { studyShelfGet } from "../features/study/studyShelfGet.ts";

/**
 * The signed-in account's study shelf in one pack, for the mobile app's
 * study mode (#780): the same read as the web's `/study/session`, and with `?deck=`
 * WEAK SPOTS' linked deck (#1213).
 */
export const GET = studyShelfGet({
  currentUserId,
  readStudyShelf,
  readFocusDeck: readFocusStudyDeck,
});
