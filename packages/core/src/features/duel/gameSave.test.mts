import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  gameOverSound,
  gameSaver,
  isUnsaved,
  NOT_SAVED_YET,
  type SaveAction,
  toldBest,
  withSave,
} from "./gameSave.ts";

/** Game over at 50, over a best of 20. */
const over = {
  ...NOT_SAVED_YET,
  phase: "gameOver",
  startedAt: 1000,
  best: 20 as number | null,
  beatsBest: true,
};
const done: SaveAction = { type: "save", step: "done", game: 1000, best: 50 };
const failed: SaveAction = { ...done, step: "failed" };
const retrying: SaveAction = { ...done, step: "retrying" };

describe("withSave", () => {
  it("tells a new best only once the game is saved", () => {
    assert.equal(over.newBest, false);
    const saved = withSave(over, done);

    assert.deepEqual([saved.newBest, saved.best], [true, 50]);
  });

  it("claims nothing after a save that failed, and tells the best once a retry gets through", () => {
    const lost = withSave(over, failed);

    assert.deepEqual(
      [lost.save, lost.newBest, lost.best],
      ["failed", false, 20],
    );
    const again = withSave(lost, retrying);

    assert.deepEqual([again.save, again.newBest], ["retrying", false]);
    assert.equal(withSave(again, done).newBest, true);
  });

  it("tells the best when the raised one was read before the save's end", () => {
    assert.equal(withSave({ ...over, best: 50 }, done).newBest, true);
  });

  it("tells no best for a game that didn't beat it, or offered none", () => {
    assert.equal(withSave({ ...over, beatsBest: false }, done).newBest, false);
    assert.equal(withSave(over, { ...done, best: null }).newBest, false);
  });

  it("leaves a best that isn't known unknown", () => {
    assert.equal(withSave({ ...over, best: null }, done).best, null);
  });

  it("raises only the best when the save lands in the next game", () => {
    const next = {
      ...NOT_SAVED_YET,
      phase: "countdown",
      startedAt: 0,
      best: 20,
    };
    const later = { ...over, startedAt: 9000 };

    assert.deepEqual(withSave(next, done), { ...next, best: 50 });
    assert.deepEqual(withSave(later, done), { ...later, best: 50 });
    assert.equal(withSave(later, failed), later);
  });
});

describe("toldBest", () => {
  it("isn't known while a game that beat the best is on its way", () => {
    assert.equal(toldBest(over), null);
    assert.equal(toldBest(withSave(over, done)), true);
    assert.equal(toldBest(withSave(over, failed)), false);
    assert.equal(toldBest({ ...over, beatsBest: false }), false);
  });
});

describe("gameOverSound", () => {
  it("waits for the save of a new best, then wins, or loses when it failed", () => {
    assert.equal(gameOverSound(over), null);
    assert.equal(gameOverSound(withSave(over, done)), "win");
    const lost = withSave(over, failed);

    assert.equal(gameOverSound(lost), "lose");
    assert.equal(gameOverSound(withSave(lost, retrying)), "lose");
  });

  it("loses at once with no new best", () => {
    assert.equal(gameOverSound({ ...over, beatsBest: false }), "lose");
  });
});

/** A saver whose sends end as `replies` say, and the steps it reported. */
function saver(...replies: boolean[]) {
  const steps: string[] = [];
  const sent: string[] = [];
  const { save, retry } = gameSaver((a) => steps.push(`${a.step} ${a.game}`));
  const game = (startedAt: number) => ({
    startedAt,
    best: 50,
    send: () => {
      sent.push(`duel-${startedAt}`);

      return Promise.resolve(replies.shift() ?? true);
    },
  });

  return { steps, sent, save, retry, game };
}

describe("gameSaver", () => {
  it("reports a save that failed", async () => {
    const s = saver(false);

    await s.save(s.game(1));
    assert.deepEqual(s.steps, ["failed 1"]);
  });

  it("sends the same game again on retry, as often as it fails", async () => {
    const s = saver(false, false, true);

    await s.save(s.game(1));
    await s.retry();
    await s.retry();
    assert.deepEqual(s.sent, ["duel-1", "duel-1", "duel-1"]);
    assert.deepEqual(s.steps, [
      "failed 1",
      "retrying 1",
      "failed 1",
      "retrying 1",
      "done 1",
    ]);
  });

  it("never sends a saved game again, nor twice for a double tap", async () => {
    const s = saver(false, true);

    await s.save(s.game(1));
    await Promise.all([s.retry(), s.retry()]);
    await s.retry();
    assert.deepEqual(s.sent, ["duel-1", "duel-1"]);
  });

  it("drops a game that failed once the next one is sent", async () => {
    const s = saver(false, true);

    await s.save(s.game(1));
    await s.save(s.game(2));
    await s.retry();
    assert.deepEqual(s.sent, ["duel-1", "duel-2"]);
  });

  it("runs what follows a send after its step is told, a failed one too", async () => {
    const s = saver(false, true);
    const after = (saved: boolean) => {
      s.steps.push(`after ${saved}`);

      return Promise.resolve();
    };

    await s.save({ ...s.game(1), after });
    await s.retry();
    assert.deepEqual(s.steps, [
      "failed 1",
      "after false",
      "retrying 1",
      "done 1",
      "after true",
    ]);
  });
});

it("a game is unsaved from its failed send until one gets through", () => {
  assert.deepEqual(
    ([null, "failed", "retrying", "done"] as const).map((save) =>
      isUnsaved({ save }),
    ),
    [false, true, true, false],
  );
});
