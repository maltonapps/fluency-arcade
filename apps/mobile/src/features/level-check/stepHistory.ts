/** Where a reducer's steps stand: the step shown, and each one before it as it was left, the first first. */
export type StepHistory<S> = { now: S; before: readonly S[] };

export const firstOf = <S>(first: S): StepHistory<S> => ({
  now: first,
  before: [],
});

/**
 * `reduce` with a way back (#1397): "back" returns to the step before as it
 * was left, its answers kept, and stays on the first. `edits` are the
 * actions that answer within a step (a tile tapped) rather than leave it,
 * so back never undoes one tap at a time.
 */
export const withBack =
  <S, A extends { type: string }>(
    reduce: (state: S, action: A) => S,
    edits: readonly A["type"][],
  ) =>
  (history: StepHistory<S>, action: A | "back"): StepHistory<S> => {
    if (action === "back") {
      const last = history.before.at(-1);

      return last === undefined
        ? history
        : { now: last, before: history.before.slice(0, -1) };
    }

    const now = reduce(history.now, action);

    if (now === history.now) {
      return history;
    }

    return {
      now,
      before: edits.includes(action.type)
        ? history.before
        : [...history.before, history.now],
    };
  };
