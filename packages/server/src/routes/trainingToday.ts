import { currentUserId } from "../auth.ts";
import { premiumOnSale } from "../features/premium/data/premium.ts";
import { trainingDeps } from "../features/training/data/training.ts";
import { trainingTodayOf } from "../features/training/trainingOf.ts";
import { trainingTodayGet } from "../features/training/trainingRoutes.ts";

/** Whether the signed-in account's training today is done or locked, for the mobile app's hub: no sets are worked out for it. */
export const GET = trainingTodayGet({
  currentUserId,
  onSale: premiumOnSale,
  read: (userId, packId) =>
    trainingTodayOf(trainingDeps, userId, packId, new Date()),
});
