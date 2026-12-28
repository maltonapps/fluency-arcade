import { readFocusStudyDeck } from "@/features/study/server/data/focusDeck";
import { readStudyShelf } from "@/features/study/server/data/studyShelf";
import { studyShelfGet } from "@/features/study/server/studyShelfGet";
import { currentUserId } from "@/server/auth";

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
