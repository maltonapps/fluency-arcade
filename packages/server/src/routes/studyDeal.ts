import { currentUserId } from "../auth.ts";
import { readStudyDeal } from "../features/study/studyDeal.ts";
import { studyDealPost } from "../features/study/studyDealPost.ts";

/**
 * A flashcard session's cards for the signed-in account, for the mobile
 * app's study mode (#780): the same read as the web's `loadStudyDeal`.
 */
export const POST = studyDealPost({ currentUserId, readStudyDeal });
