/**
 * Unit tests for story mode's scene list (#594): each scene's chip, the
 * next scene a cleared game offers, and which premium stories show and are
 * locked (#1471).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { loadScenes } from "../../packs/index.ts";
import {
  freeScenes,
  isPremiumLocked,
  nextScene,
  sceneStates,
  shownScenes,
} from "./sceneList.ts";

const scenes = ["cafe", "train", "market", "bus"].map((id) => ({ id }));

/** Two free scenes, then two premium ones. */
const withPremium = [
  { id: "cafe" },
  { id: "train" },
  { id: "pharmacy", premium: true as const },
  { id: "bank", premium: true as const },
];
const ids = (list: readonly { id: string }[]) => list.map(({ id }) => id);

describe("shownScenes", () => {
  it("has every scene, in order, once premium is on sale", () => {
    assert.deepEqual(shownScenes(withPremium, true), withPremium);
  });

  it("leaves premium stories out while premium isn't on sale", () => {
    assert.deepEqual(ids(shownScenes(withPremium, false)), ["cafe", "train"]);
  });

  it("holds back the Spanish pack's own premium story until then", async () => {
    const spanish = await loadScenes("es-en");
    const shown = ids(shownScenes(spanish, false));

    assert.ok(ids(spanish).includes("pharmacy"));
    assert.ok(!shown.includes("pharmacy"));
    assert.equal(shown[0], "cafe");
  });
});

describe("freeScenes", () => {
  it("are the ones a sign-in opens", () => {
    assert.deepEqual(ids(freeScenes(withPremium)), ["cafe", "train"]);
  });
});

describe("isPremiumLocked", () => {
  it("is a premium story for an account without premium, and no other", () => {
    const [cafe, , pharmacy] = withPremium;

    assert.equal(isPremiumLocked(pharmacy, false), true);
    assert.equal(isPremiumLocked(pharmacy, true), false);
    assert.equal(isPremiumLocked(cafe, false), false);
  });
});

describe("sceneStates", () => {
  it("marks the cleared scenes, the first one not cleared, then the rest", () => {
    assert.deepEqual(
      sceneStates(scenes, { cafe: "easy", market: "hard" }, false),
      ["cleared", "next", "cleared", "later"],
    );
  });

  it("locks every scene after the first for a guest", () => {
    assert.deepEqual(sceneStates(scenes, null, false), [
      "next",
      "locked",
      "locked",
      "locked",
    ]);
  });

  it("has no next scene once every one is cleared", () => {
    assert.deepEqual(
      sceneStates(scenes.slice(0, 2), { cafe: "easy", train: "medium" }, false),
      ["cleared", "cleared"],
    );
  });

  it("locks the premium stories for a free account, and lights none of them", () => {
    assert.deepEqual(sceneStates(withPremium, {}, false), [
      "next",
      "later",
      "premium",
      "premium",
    ]);
    assert.deepEqual(
      sceneStates(withPremium, { cafe: "easy", train: "easy" }, false),
      ["cleared", "cleared", "premium", "premium"],
    );
  });

  it("locks a premium story cleared before premium ended, and shows it cleared once it is back", () => {
    const cleared = { cafe: "easy", train: "easy", pharmacy: "hard" };

    assert.deepEqual(sceneStates(withPremium, cleared, false), [
      "cleared",
      "cleared",
      "premium",
      "premium",
    ]);
    assert.deepEqual(sceneStates(withPremium, cleared, true), [
      "cleared",
      "cleared",
      "cleared",
      "next",
    ]);
  });

  it("treats a premium story as any other with premium", () => {
    assert.deepEqual(sceneStates(withPremium, { cafe: "easy" }, true), [
      "cleared",
      "next",
      "later",
      "later",
    ]);
  });

  it("locks a premium story behind sign-in for a guest, as every one after the first", () => {
    assert.deepEqual(sceneStates(withPremium, null, false), [
      "next",
      "locked",
      "locked",
      "locked",
    ]);
  });
});

describe("nextScene", () => {
  it("is the first scene after this one not cleared yet", () => {
    assert.equal(
      nextScene(scenes, { train: "easy" }, "cafe", false)?.id,
      "market",
    );
  });

  it("goes round to the scenes before this one", () => {
    assert.equal(
      nextScene(scenes, { bus: "easy" }, "market", false)?.id,
      "cafe",
    );
  });

  it("is none when every other scene is cleared, or for a guest", () => {
    assert.equal(
      nextScene(
        scenes,
        { train: "easy", market: "easy", bus: "easy" },
        "cafe",
        false,
      ),
      undefined,
    );
    assert.equal(nextScene(scenes, null, "cafe", false), undefined);
  });

  it("skips the premium stories for a free account, and is none once every free one is cleared", () => {
    assert.equal(nextScene(withPremium, {}, "train", false)?.id, "cafe");
    assert.equal(
      nextScene(withPremium, { cafe: "easy" }, "train", false),
      undefined,
    );
  });

  it("goes on to the premium stories with premium", () => {
    assert.equal(nextScene(withPremium, {}, "train", true)?.id, "pharmacy");
    assert.equal(
      nextScene(withPremium, { cafe: "easy" }, "pharmacy", true)?.id,
      "bank",
    );
  });

  it("goes to a free scene from a premium story whose premium ended part way", () => {
    assert.equal(nextScene(withPremium, {}, "pharmacy", false)?.id, "cafe");
  });
});
