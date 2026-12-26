/**
 * Saving a finished game to the account, and what its game over may claim
 * meanwhile: a new best is told only once it is saved, and a game that
 * couldn't be saved says so, with TRY AGAIN (#1396).
 */

/** How the save of the game at game over ended, or that TRY AGAIN is sending it again. */
type SaveStep = "done" | "failed" | "retrying";

/** What a game's state keeps of its save. */
export type SavedGame = {
  /** The game ended over the account's best. Never shown: the best isn't saved yet. */
  beatsBest: boolean;
  /** NEW BEST!: the game beat the account's best, and that is saved. */
  newBest: boolean;
  /** Null until the game's first save has ended, and for a guest, who has none. */
  save: SaveStep | null;
};

/** A game still being played, or whose save hasn't ended. */
export const NOT_SAVED_YET: SavedGame = {
  beatsBest: false,
  newBest: false,
  save: null,
};

/** A step of a game's save: the game by its `startedAt`, and the score offered as its best (null for none). */
export type SaveAction = {
  type: "save";
  step: SaveStep;
  game: number;
  best: number | null;
};

/**
 * The state after a step of a save. One that ends once the next game is on
 * only raises the best that game has to beat.
 */
export function withSave<
  S extends SavedGame & {
    phase: string;
    startedAt: number;
    best: number | null;
  },
>(state: S, { step, game, best: offered }: SaveAction): S {
  const saved = step === "done" && offered !== null;
  const best =
    saved && state.best !== null ? Math.max(state.best, offered) : state.best;

  if (state.phase !== "gameOver" || state.startedAt !== game) {
    return best === state.best ? state : { ...state, best };
  }

  return { ...state, best, save: step, newBest: saved && state.beatsBest };
}

/** Whether game over tells a new best; null while the save it hangs on is on its way. */
export const toldBest = ({
  beatsBest,
  newBest,
  save,
}: SavedGame): boolean | null => (beatsBest && save === null ? null : newBest);

/** Whether game over says that its game wasn't saved. Stik's tip, which says what the account kept, stays out meanwhile. */
export const isUnsaved = ({ save }: Pick<SavedGame, "save">): boolean =>
  save === "failed" || save === "retrying";

/** Game over's sound: a NEW BEST! wins. Null while that isn't known. */
export function gameOverSound(state: SavedGame): "win" | "lose" | null {
  const best = toldBest(state);

  return best === null ? null : best ? "win" : "lose";
}

/** A finished or abandoned game to save. */
export type GameToSave = {
  startedAt: number;
  /** The score offered as the account's best; null for none. */
  best: number | null;
  /** Sends the game, the same record each time, so the server keeps one. Never rejects: answers whether it is saved. */
  send: () => Promise<boolean>;
  /** What the app reads again after a send, told whether it got through. */
  after?: (saved: boolean) => Promise<void>;
};

/** Saves one screen's games, telling `onStep` how each send ended; `retry` sends the last one again if it failed. */
export function gameSaver(onStep: (action: SaveAction) => void) {
  let last: { game: GameToSave; failed: boolean } | null = null;

  const attempt = async (sent: NonNullable<typeof last>) => {
    const { startedAt, best, send, after } = sent.game;
    const saved = await send();

    sent.failed = !saved;
    onStep({
      type: "save",
      step: saved ? "done" : "failed",
      game: startedAt,
      best,
    });
    await after?.(saved);
  };

  return {
    save: (game: GameToSave) => {
      last = { game, failed: false };

      return attempt(last);
    },
    retry: async () => {
      if (!last?.failed) {
        return;
      }

      // Set at once, so a double tap sends it once.
      last.failed = false;
      const { startedAt: game, best } = last.game;

      onStep({ type: "save", step: "retrying", game, best });
      await attempt(last);
    },
  };
}
