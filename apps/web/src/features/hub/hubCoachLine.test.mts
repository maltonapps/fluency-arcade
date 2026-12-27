/**
 * Unit tests for what Stik says on the hub: a tip's line once the pack's
 * words load, and the line laid out with a stand-in word until then.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { fitsBeside } from "@fluency-arcade/core/features/coach/coachPhase";
import { en, type InterfaceText } from "@fluency-arcade/core/i18n/en";
import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";
import { createTranslator } from "next-intl";

import { lineFor, reserveFor } from "./hubCoachLine.ts";

const messages: InterfaceText = en;
const t = createTranslator({ locale: "en", messages });

const pack = await loadPack("ko-en");
const shell = getPackShell("ko-en");
const item = pack.words.at(0);

if (!item) {
  throw new Error("ko-en has no words");
}

const missed = {
  kind: "missed",
  count: 3,
  itemId: item.id,
  note: null,
} as const;
const words = (text: readonly unknown[]) =>
  text.filter(
    (p): p is { text: string; lang: string } => typeof p === "object",
  );

describe("lineFor", () => {
  it("names the pack word once the pack's words have loaded", () => {
    const line = lineFor(missed, pack, t);

    assert.deepEqual(line && words(line.text).map((w) => w.text), [
      item.target,
    ]);
  });

  it("waits (null) for a word tip while the pack hasn't loaded", () => {
    assert.equal(lineFor(missed, null, t), null);
    assert.equal(
      lineFor({ kind: "direction", weaker: "toTarget" }, null, t),
      null,
    );
  });

  it("falls back to the nudge for an item id the pack no longer has", () => {
    const line = lineFor({ ...missed, itemId: "gone-item" }, pack, t);

    assert.deepEqual(line?.tip, { kind: "nudge" });
  });
});

describe("reserveFor", () => {
  it("puts an unseen stand-in, tagged with the target language, where the word goes", () => {
    const line = reserveFor(missed, shell, t);
    const found = words(line?.text ?? []);
    const standIn = found.at(0);

    assert.equal(found.length, 1);
    assert.ok(standIn);
    assert.equal(standIn.lang, shell.meta.target.code);
    assert.match(standIn.text, /^\u00a0+$/);
    assert.deepEqual(line?.tip, missed);
  });

  it("names the shell's language for a weaker-direction tip", () => {
    const line = reserveFor({ kind: "direction", weaker: "toBase" }, shell, t);

    const text = (line?.text ?? [])
      .map((p) => (typeof p === "string" ? p : p.text))
      .join("");

    assert.ok(text.includes(shell.meta.target.name));
  });

  it("chooses the button's place as the loaded line does, whatever the word", () => {
    const note = { ...missed, note: "x".repeat(20) };
    const loaded = lineFor(note, pack, t);
    const reserved = reserveFor(note, shell, t);

    assert.ok(loaded && reserved);
    assert.equal(fitsBeside(reserved.text), fitsBeside(loaded.text));
  });
});

describe("the welcome tip", () => {
  it("sends a player with no game in the course to learn words first, beside its button", () => {
    const line = lineFor({ kind: "welcome" }, null, t);

    assert.deepEqual(line?.text, [
      "Learn a few words and I'll start your stats.",
    ]);
    assert.equal(fitsBeside(line.text), true);
  });
});

describe("the new guest's tip", () => {
  it("invites a guest to their first five words, promising no stats, beside its button", () => {
    const line = lineFor({ kind: "firstWords" }, null, t);

    assert.deepEqual(line?.text, ["Learn your first five words."]);
    assert.equal(fitsBeside(line.text), true);
  });
});
