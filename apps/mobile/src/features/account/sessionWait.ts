/** Whether the screens can be drawn before the app knows if the player is signed in: always on a phone, whose splash screen covers them. A browser has none (`sessionWait.web.ts`). */
export const useSessionWait = (_known: boolean): boolean => true;
