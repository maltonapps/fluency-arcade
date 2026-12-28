/**
 * Unit tests for the keys every screen shares: number keys that pick an
 * option or card, and when Escape leaves a duel.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { numberKey } from "./keys.ts";

const press = (key: string, held: Partial<Record<string, boolean>> = {}) => ({
  key,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  repeat: false,
  ...held,
});

describe("numberKey", () => {
  it("reads 1 to the number of options", () => {
    assert.equal(numberKey(press("1"), 4), 1);
    assert.equal(numberKey(press("4"), 4), 4);
  });

  it("reads 0 as the tenth, where there are ten or more", () => {
    assert.equal(numberKey(press("0"), 10), 10);
    assert.equal(numberKey(press("0"), 12), 10);
  });

  it("ignores numbers past the last option, 0 under ten options and other keys", () => {
    assert.equal(numberKey(press("5"), 4), undefined);
    assert.equal(numberKey(press("0"), 4), undefined);
    assert.equal(numberKey(press("0"), 9), undefined);
    assert.equal(numberKey(press("a"), 4), undefined);
    assert.equal(numberKey(press("12"), 20), undefined);
  });

  it("ignores a number with Alt, Ctrl or Meta held, so Cmd+1 doesn't answer", () => {
    assert.equal(numberKey(press("1", { metaKey: true }), 4), undefined);
    assert.equal(numberKey(press("1", { ctrlKey: true }), 4), undefined);
    assert.equal(numberKey(press("1", { altKey: true }), 4), undefined);
  });

  it("ignores a held key's repeats", () => {
    assert.equal(numberKey(press("2", { repeat: true }), 4), undefined);
  });
});
