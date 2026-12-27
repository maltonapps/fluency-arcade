/**
 * Unit tests for the Wordbook's PRACTISE on the DUE count (#1414): the deck
 * it asks study mode for, and the direction it hands over.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { loadPack } from "../../packs/index.ts";
import { practiseLink } from "./practise.ts";

const pack = await loadPack("ko-en");
const [a, b, c] = pack.words;

describe("practiseLink", () => {
  it("asks for NEW WORDS with nothing due, and leaves the remembered direction", () => {
    assert.deepEqual(practiseLink(pack, []), { deck: "new", handOff: null });
  });

  it("asks for DUE with a single item due, on BOTH, in the way most were last missed", () => {
    assert.deepEqual(
      practiseLink(pack, [{ itemId: a.id, recall: 0.4, missKind: "toBase" }]),
      { deck: "due", handOff: { direction: "toBase", both: "both" } },
    );
    assert.deepEqual(
      practiseLink(pack, [
        { itemId: a.id, recall: 0.2, missKind: "toBase" },
        { itemId: b.id, recall: 0.4, missKind: "toTarget" },
        { itemId: c.id, recall: 0.5, missKind: "toTarget" },
      ]),
      { deck: "due", handOff: { direction: "toTarget", both: "both" } },
    );
  });
});
