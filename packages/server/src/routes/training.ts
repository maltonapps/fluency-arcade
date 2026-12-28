import { currentUserId } from "../auth.ts";
import { premiumOnSale } from "../features/premium/data/premium.ts";
import { trainingDeps } from "../features/training/data/training.ts";
import {
  startTrainingOf,
  trainingOf,
} from "../features/training/trainingOf.ts";
import {
  trainingGet,
  trainingPost,
} from "../features/training/trainingRoutes.ts";

/**
 * The signed-in account's daily training in one pack, for the mobile app
 * (#1463): today's sets as kept, or as START would deal them. A set's answers
 * are recorded through `POST /api/duels`, the web's own write.
 */
export const GET = trainingGet({
  currentUserId,
  onSale: premiumOnSale,
  read: (userId, packId) =>
    trainingOf(trainingDeps, userId, packId, new Date()),
});

/** START: deals today's training, or gives back the one already started. */
export const POST = trainingPost({
  currentUserId,
  onSale: premiumOnSale,
  start: (userId, input) =>
    startTrainingOf(trainingDeps, userId, input, new Date()),
});
