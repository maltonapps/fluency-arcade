import { premiumOnSale } from "@/features/premium/server/data/premium";
import { trainingDeps } from "@/features/training/server/data/training";
import { trainingTodayOf } from "@/features/training/server/trainingOf";
import { trainingTodayGet } from "@/features/training/server/trainingRoutes";
import { currentUserId } from "@/server/auth";

/** Whether the signed-in account's training today is done or locked, for the mobile app's hub: no sets are worked out for it. */
export const GET = trainingTodayGet({
  currentUserId,
  onSale: premiumOnSale,
  read: (userId, packId) =>
    trainingTodayOf(trainingDeps, userId, packId, new Date()),
});
