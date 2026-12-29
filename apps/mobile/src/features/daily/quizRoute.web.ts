import type { useRouter } from "expo-router";

/** Opens the daily's quiz as a page of its own, as on the website: the browser's Back goes to the learn screen. */
export const openQuiz = (router: ReturnType<typeof useRouter>) => {
  router.push({ pathname: "/daily", params: { quiz: "1" } });
};

/** The quiz's BACK, before it is done: the hub, past the learn screen under it. */
export const leaveQuiz = (router: ReturnType<typeof useRouter>) => {
  router.dismissTo("/");
};
