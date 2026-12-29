import type { useRouter } from "expo-router";

import { goBack } from "@/lib/goBack";

/** Opens the daily's quiz in the learn screen's place: the swipe back goes to where the player came from. */
export const openQuiz = (router: ReturnType<typeof useRouter>) => {
  router.setParams({ quiz: "1" });
};

/** The quiz's BACK, before it is done. */
export const leaveQuiz = (router: ReturnType<typeof useRouter>) => {
  goBack(router, "/");
};
