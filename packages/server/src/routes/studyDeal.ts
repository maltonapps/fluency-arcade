import { readStudyDeal } from "@/features/study/server/studyDeal";
import { studyDealPost } from "@/features/study/server/studyDealPost";
import { currentUserId } from "@/server/auth";

/**
 * A flashcard session's cards for the signed-in account, for the mobile
 * app's study mode (#780): the same read as the web's `loadStudyDeal`.
 */
export const POST = studyDealPost({ currentUserId, readStudyDeal });
