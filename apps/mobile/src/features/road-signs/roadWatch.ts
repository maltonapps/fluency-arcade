/**
 * What a Road signs run owes the player who left the app (#1452), as the
 * web's `useRoadSigns` keeps it for a hidden tab. A phone's timers sleep in
 * the background and go off as the app returns, before or after it is told
 * so, so a sign's end is kept as a time, not only as its timer. No React;
 * loadable by `node --test`.
 */
export function roadWatch() {
  let away = false;
  /** When the sign that is up will have gone; null with none up. */
  let goneAt: number | null = null;
  /** A sign passed while the app was away. */
  let unseen = false;
  /** A round came due while the app was away. */
  let due = false;

  return {
    signUp: (until: number) => {
      goneAt = until;
    },
    /** The sign was taken down (it passed, or BACK). */
    signDown: () => {
      goneAt = null;
    },
    /** The sign's timer went off: whether it passed in front of the player. */
    signGone: (): boolean => {
      const up = goneAt !== null;

      goneAt = null;
      unseen = unseen || (up && away);

      return up && !away;
    },
    /** The next round is due: whether to deal it now, or once the app is back. */
    roundDue: (): boolean => {
      due = away;

      return !away;
    },
    /** The app left the front or came back (`active`): what to do about it. */
    appChange: (
      active: boolean,
      now: number,
    ): { showAgain: boolean; deal: boolean } => {
      away = !active;

      if (away) {
        return { showAgain: false, deal: false };
      }

      const showAgain = unseen || (goneAt !== null && now >= goneAt);
      const deal = due;

      if (showAgain) {
        goneAt = null;
      }

      unseen = false;
      due = false;

      return { showAgain, deal };
    },
  };
}
