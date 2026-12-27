/**
 * Whether the app knows if the player is signed in, so the splash screen can
 * go (#1424): at once with a session stored on the phone, which Better Auth
 * gives before the server has confirmed it (`isPending` stays true until
 * then), else when the read has finished.
 */
export const sessionKnown = ({
  data,
  isPending,
}: {
  data: object | null;
  isPending: boolean;
}): boolean => data != null || !isPending;
