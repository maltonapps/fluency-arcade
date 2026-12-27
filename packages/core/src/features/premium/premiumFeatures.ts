/** What premium has, by the name its text and icon go by. */
export type PremiumFeatureId =
  | "noAds"
  | "dailyTraining"
  | "weeklyReport"
  | "fullerStats"
  | "extraStories"
  | "offlinePlay"
  | "memorySettings";

type PremiumFeature = {
  id: PremiumFeatureId;
  /** Whether it is built: the premium screen lists only what a player really gets (#1434). */
  finished: boolean;
};

/** Everything premium will have, in the premium screen's order. The PR that finishes one sets its `finished`. */
export const PREMIUM_FEATURES: readonly PremiumFeature[] = [
  { id: "noAds", finished: false },
  { id: "dailyTraining", finished: false },
  { id: "weeklyReport", finished: false },
  { id: "fullerStats", finished: false },
  { id: "extraStories", finished: false },
  { id: "offlinePlay", finished: false },
  { id: "memorySettings", finished: false },
];

/** The features the premium screen lists. */
export const finishedFeatures = (features: readonly PremiumFeature[]) =>
  features.filter((f) => f.finished).map((f) => f.id);
