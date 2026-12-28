/**
 * Unit tests for story mode's scene rules: a scene's words and YOU lines,
 * and the checks `pnpm check:packs` runs on a pack's `scenes.json`.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { Item, Scene } from "../../packs/types.ts";
import {
  breakdownGrammar,
  breakdownParts,
  lineOfPrompt,
  sayingMaxMs,
  sceneProblems,
  sceneWordIds,
  sceneWords,
  youLineNumber,
  youLines,
} from "./scenes.ts";

const word = (id: string, target: string): Item => ({
  id,
  kind: "word",
  wordType: "noun",
  target,
  base: [id],
  tier: 1,
});

const POLITE: Item = {
  id: "grammar.polite",
  kind: "grammar",
  target: "-요",
  base: "polite ending",
  tier: 1,
  group: "verb-forms",
};

const ITEMS: Item[] = [
  word("커피.coffee", "커피"),
  word("주다.give", "주다"),
  word("메뉴.menu", "메뉴"),
  POLITE,
];

const CAFE: Scene = {
  id: "cafe",
  name: "At the café",
  target: "카페에서",
  icon: "cup",
  lines: [
    {
      speaker: "staff",
      target: "메뉴 여기 있어요.",
      base: "Here’s the menu.",
      items: [{ id: "메뉴.menu" }],
      breakdown: [
        { text: "메뉴", base: "menu" },
        { text: "여기", base: "here" },
        { text: "있어요", base: "there is" },
      ],
    },
    {
      speaker: "you",
      target: "커피 주세요.",
      base: "Coffee, please.",
      items: [{ id: "커피.coffee" }, { id: "주다.give", form: "주세요" }],
      breakdown: [
        { text: "커피", base: "coffee" },
        { text: "주세요", base: "please give", note: "주다 + -세요" },
      ],
    },
    {
      speaker: "staff",
      target: "커피요?",
      base: "Coffee?",
      items: [{ id: "커피.coffee" }],
      breakdown: [
        {
          text: "커피요",
          base: "coffee",
          grammar: "grammar.polite",
        },
      ],
    },
  ],
};

describe("sceneWordIds", () => {
  it("lists the items the lines use, once each, in order of first use", () => {
    assert.deepEqual(sceneWordIds(CAFE), [
      "메뉴.menu",
      "커피.coffee",
      "주다.give",
    ]);
  });
});

describe("youLines", () => {
  it("keeps only the lines the player plays", () => {
    assert.deepEqual(
      youLines(CAFE).map((l) => l.target),
      ["커피 주세요."],
    );
  });
});

describe("sceneProblems", () => {
  it("passes a well-formed scene", () => {
    assert.deepEqual(sceneProblems([CAFE], ITEMS), []);
  });

  it("finds a repeated scene id", () => {
    assert.deepEqual(sceneProblems([CAFE, CAFE], ITEMS), [
      "scenes.json cafe: id used twice",
    ]);
  });

  it("finds an item id the pack doesn't have", () => {
    const scene = {
      ...CAFE,
      lines: [{ ...CAFE.lines[1], items: [{ id: "차.tea" }] }],
    };

    assert.deepEqual(sceneProblems([scene], ITEMS), [
      "scenes.json cafe line 1: no item 차.tea",
    ]);
  });

  it("finds a scene with no YOU line", () => {
    const scene = { ...CAFE, lines: [CAFE.lines[0]] };

    assert.deepEqual(sceneProblems([scene], ITEMS), [
      "scenes.json cafe: no YOU line",
    ]);
  });

  it("finds a YOU line tagged with no item", () => {
    const scene = { ...CAFE, lines: [{ ...CAFE.lines[1], items: [] }] };

    assert.deepEqual(sceneProblems([scene], ITEMS), [
      "scenes.json cafe line 1: a YOU line needs at least one item",
    ]);
  });

  it("finds an item whose form isn't in the line", () => {
    const scene = {
      ...CAFE,
      lines: [{ ...CAFE.lines[1], items: [{ id: "주다.give" }] }],
    };

    assert.deepEqual(sceneProblems([scene], ITEMS), [
      "scenes.json cafe line 1: 주다 is not in the line",
    ]);
  });
});

describe("sceneProblems on premium stories", () => {
  const free = (id: string): Scene => ({ ...CAFE, id });
  const premium = (id: string): Scene => ({ ...CAFE, id, premium: true });

  it("passes them after the free ones", () => {
    assert.deepEqual(
      sceneProblems([free("cafe"), premium("bank"), premium("gym")], ITEMS),
      [],
    );
  });

  it("finds a free scene after a premium one", () => {
    assert.deepEqual(
      sceneProblems(
        [free("cafe"), premium("bank"), free("train"), free("bus")],
        ITEMS,
      ),
      [
        "scenes.json train: a free scene after a premium one",
        "scenes.json bus: a free scene after a premium one",
      ],
    );
  });

  it("finds a premium first scene, the one a guest plays", () => {
    assert.deepEqual(sceneProblems([premium("bank")], ITEMS), [
      "scenes.json bank: the first scene must be free",
    ]);
  });
});

describe("sceneProblems on repeated words", () => {
  it("finds a YOU line whose every item it says twice, so Medium has no gap", () => {
    const scene = {
      ...CAFE,
      lines: [
        {
          speaker: "you" as const,
          target: "커피 주세요. 커피 주세요.",
          base: "Coffee, please. Coffee, please.",
          items: [{ id: "커피.coffee" }, { id: "주다.give", form: "주세요" }],
          breakdown: [{ text: "커피 주세요.", base: "coffee, please" }],
        },
      ],
    };

    assert.deepEqual(sceneProblems([scene], ITEMS), [
      "scenes.json cafe line 1: a YOU line needs an item it says only once",
    ]);
  });
});

describe("sceneProblems on breakdowns", () => {
  it("finds a part the line doesn't say", () => {
    const line = {
      ...CAFE.lines[1],
      breakdown: [{ text: "차", base: "tea" }],
    };

    assert.deepEqual(sceneProblems([{ ...CAFE, lines: [line] }], ITEMS), [
      "scenes.json cafe line 1: breakdown part 차 is not in the line in order",
    ]);
  });

  it("finds parts out of the line's order", () => {
    const line = {
      ...CAFE.lines[1],
      breakdown: [
        { text: "주세요", base: "please give" },
        { text: "커피", base: "coffee" },
      ],
    };

    assert.deepEqual(sceneProblems([{ ...CAFE, lines: [line] }], ITEMS), [
      "scenes.json cafe line 1: breakdown part 커피 is not in the line in order",
    ]);
  });

  it("finds a grammar id that isn't one of the pack's grammar points", () => {
    const line = {
      ...CAFE.lines[1],
      breakdown: [
        { text: "커피", base: "coffee", grammar: "grammar.counter-cups" },
        { text: "주세요", base: "please give", grammar: "주다.give" },
      ],
    };

    assert.deepEqual(sceneProblems([{ ...CAFE, lines: [line] }], ITEMS), [
      "scenes.json cafe line 1: no grammar point grammar.counter-cups",
      "scenes.json cafe line 1: no grammar point 주다.give",
    ]);
  });
});

describe("sceneProblems on tiles", () => {
  it("passes tiles that join back into the line", () => {
    const line = { ...CAFE.lines[1], tiles: ["커피", " 주세요."] };

    assert.deepEqual(sceneProblems([{ ...CAFE, lines: [line] }], ITEMS), []);
  });

  it("finds tiles that don't join back into the line", () => {
    const line = { ...CAFE.lines[1], tiles: ["커피", "주세요."] };

    assert.deepEqual(sceneProblems([{ ...CAFE, lines: [line] }], ITEMS), [
      'scenes.json cafe line 1: tiles don\'t join to "커피 주세요."',
    ]);
  });
});

describe("breakdownGrammar", () => {
  it("lists the grammar points the scene's breakdowns name, once each", () => {
    const scene = { ...CAFE, lines: [...CAFE.lines, CAFE.lines[2]] };

    assert.deepEqual(breakdownGrammar(scene, ITEMS), [
      { id: "grammar.polite", target: "-요", base: "polite ending" },
    ]);
  });
});

describe("breakdownParts", () => {
  const POLITE = { id: "grammar.polite", target: "-요", base: "polite ending" };

  it("gives each part of the line the grammar point it names", () => {
    assert.deepEqual(breakdownParts(CAFE.lines[2], [POLITE]), [
      {
        text: "커피요",
        base: "coffee",
        grammar: "grammar.polite",
        point: POLITE,
      },
    ]);
  });

  it("gives no point to a part without grammar or one the list lacks", () => {
    assert.deepEqual(
      breakdownParts(CAFE.lines[1], [POLITE]).map((p) => p.point),
      [null, null],
    );
    assert.equal(breakdownParts(CAFE.lines[2], [])[0]?.point, null);
  });
});

describe("sayingMaxMs", () => {
  it("waits longer for a longer line, from a floor", () => {
    assert.equal(sayingMaxMs(""), 1500);
    assert.equal(sayingMaxMs("커피 주세요."), 1500 + 7 * 150);
  });
});

describe("lineOfPrompt", () => {
  it("reads the scene's line a story round's prompt id names, from 0", () => {
    assert.equal(lineOfPrompt("cafe.1"), 0);
    assert.equal(lineOfPrompt("cafe.12"), 11);
    assert.equal(lineOfPrompt("at.the.cafe.3"), 2);
  });
});

describe("youLineNumber", () => {
  const [staff, you] = CAFE.lines;

  it("counts only the YOU lines when STAFF and YOU alternate", () => {
    const scene = { ...CAFE, lines: [staff, you, staff, { ...you }] };

    assert.equal(youLineNumber(scene, "cafe.2"), 1);
    assert.equal(youLineNumber(scene, "cafe.4"), 2);
  });

  it("counts each of a speaker's two lines in a row", () => {
    const scene = {
      ...CAFE,
      lines: [staff, staff, you, { ...you }, staff, { ...you }],
    };

    assert.equal(youLineNumber(scene, "cafe.3"), 1);
    assert.equal(youLineNumber(scene, "cafe.4"), 2);
    assert.equal(youLineNumber(scene, "cafe.6"), 3);
  });
});

describe("sceneWords", () => {
  it("lists the scene's words in order of first use, each with its first meaning and its note", () => {
    const items: Item[] = [
      ...ITEMS.slice(0, 2),
      {
        id: "메뉴.menu",
        kind: "word",
        wordType: "noun",
        target: "메뉴",
        base: ["menu", "the menu"],
        tier: 1,
      } satisfies Item,
    ];

    assert.deepEqual(
      sceneWords(items, CAFE, { "커피.coffee": "A loanword." }),
      [
        { id: "메뉴.menu", target: "메뉴", base: "menu", note: null },
        {
          id: "커피.coffee",
          target: "커피",
          base: "커피.coffee",
          note: "A loanword.",
        },
        { id: "주다.give", target: "주다", base: "주다.give", note: null },
      ],
    );
  });

  it("leaves out a tagged item the pack doesn't have", () => {
    assert.deepEqual(
      sceneWords(ITEMS.slice(0, 2), CAFE, {}).map((w) => w.id),
      ["커피.coffee", "주다.give"],
    );
  });
});
