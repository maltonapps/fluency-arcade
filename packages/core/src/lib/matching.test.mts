/**
 * Unit tests for answer matching, run against real packs' matching settings.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import esEn from "../packs/es-en/matching.json" with { type: "json" };
import esWords from "../packs/es-en/words.json" with { type: "json" };
import frEn from "../packs/fr-en/matching.json" with { type: "json" };
import { listPacks, loadPack } from "../packs/index.ts";
import jaEn from "../packs/ja-en/matching.json" with { type: "json" };
import jaWords from "../packs/ja-en/words.json" with { type: "json" };
import koEn from "../packs/ko-en/matching.json" with { type: "json" };
import koWords from "../packs/ko-en/words.json" with { type: "json" };
import plEn from "../packs/pl-en/matching.json" with { type: "json" };
import plWords from "../packs/pl-en/words.json" with { type: "json" };
import { matchingSettingsSchema } from "../packs/schema.ts";
import type { MatchingSettings } from "../packs/types.ts";
import zhEn from "../packs/zh-en/matching.json" with { type: "json" };
import zhWords from "../packs/zh-en/words.json" with { type: "json" };
import {
  isAcceptedAnswer,
  normalizeAnswer,
  splitTrailingClarifier,
} from "./matching.ts";

const fr = matchingSettingsSchema.parse(frEn);
const es = matchingSettingsSchema.parse(esEn);
const ko = matchingSettingsSchema.parse(koEn);
const pl = matchingSettingsSchema.parse(plEn);
const ja = matchingSettingsSchema.parse(jaEn);
const zh = matchingSettingsSchema.parse(zhEn);

const accepts = (
  settings: MatchingSettings,
  lang: string,
  accepted: string[],
  given: string,
) => isAcceptedAnswer(given, accepted, settings, lang);

describe("elided leading words", () => {
  const elided: MatchingSettings = {
    ignoreDiacritics: true,
    ignoreElidedWords: { fr: ["l'"] },
  };

  it("accepts the answer with the elided word, joined on, or left off", () => {
    for (const given of ["l'été", "lete", "ete", "L'Été", "l’été"]) {
      assert.ok(accepts(elided, "fr", ["l'été"], given), given);
    }
  });

  it("doesn't accept the elided word alone, or join one the answer doesn't have", () => {
    assert.ok(!accepts(elided, "fr", ["l'été"], "l'"));
    assert.ok(!accepts(elided, "fr", ["été"], "lete"));
  });

  it("can't be combined with ignorePunctuation, which would strip the apostrophe first", () => {
    const both = { ignorePunctuation: true, ignoreElidedWords: { fr: ["l'"] } };

    assert.ok(!matchingSettingsSchema.safeParse(both).success);
  });

  it("only applies in the language it is set for", () => {
    assert.ok(!accepts(elided, "en", ["été"], "l'été"));
  });
});

describe("French answers", () => {
  it("accepts l'eau, leau and eau for l'eau", () => {
    for (const given of ["l'eau", "leau", "eau", "L'Eau", "l’eau", "l' eau"]) {
      assert.ok(accepts(fr, "fr", ["l'eau"], given), given);
    }
  });

  it("doesn't accept another word or the elided word alone", () => {
    for (const given of ["lait", "l'", "l", "eaux", "le eau x"]) {
      assert.ok(!accepts(fr, "fr", ["l'eau"], given), given);
    }
  });

  it("ignores leading articles", () => {
    for (const given of ["le chat", "chat", "un chat", "Le Chat"]) {
      assert.ok(accepts(fr, "fr", ["le chat"], given), given);
    }

    for (const given of ["la maison", "maison", "une maison"]) {
      assert.ok(accepts(fr, "fr", ["la maison"], given), given);
    }

    for (const given of ["les yeux", "yeux", "des yeux"]) {
      assert.ok(accepts(fr, "fr", ["les yeux"], given), given);
    }
  });

  it("keeps an article that is the whole answer", () => {
    assert.equal(normalizeAnswer("la", fr, "fr"), "la");
  });

  it("makes accents optional but keeps the letters", () => {
    for (const given of ["l'été", "l'ete", "lete", "ete"]) {
      assert.ok(accepts(fr, "fr", ["l'été"], given), given);
    }

    for (const given of ["le café", "cafe", "CAFÉ"]) {
      assert.ok(accepts(fr, "fr", ["le café"], given), given);
    }

    assert.ok(!accepts(fr, "fr", ["le café"], "caf"));
  });

  it("counts a phone keyboard's curly apostrophe as straight", () => {
    assert.ok(accepts(fr, "fr", ["aujourd'hui"], "aujourd’hui"));
    assert.ok(accepts(fr, "en", ["o'clock"], "o’clock"));
  });

  it("doesn't join a spaced article on", () => {
    assert.ok(!accepts(fr, "fr", ["le chat"], "lechat"));
  });

  it("ignores English articles and verb markers", () => {
    for (const given of ["water", "the water", "The Water"]) {
      assert.ok(accepts(fr, "en", ["water"], given), given);
    }

    for (const given of ["an apple", "apple", "a apple"]) {
      assert.ok(accepts(fr, "en", ["apple"], given), given);
    }

    for (const given of ["eat", "to eat"]) {
      assert.ok(accepts(fr, "en", ["to eat"], given), given);
    }
  });

  it("doesn't strip an elision in English", () => {
    assert.ok(!accepts(fr, "en", ["eau"], "l'eau"));
  });
});

describe("Spanish answers", () => {
  it("keep their articles and accents optional", () => {
    for (const given of ["el agua", "agua", "un agua"]) {
      assert.ok(accepts(es, "es", ["el agua"], given), given);
    }

    assert.ok(accepts(es, "es", ["el día"], "dia"));
  });
});

describe("letters typed as another letter", () => {
  const folded: MatchingSettings = {
    caseInsensitive: false,
    ignoreDiacritics: true,
    foldLetters: { pl: { ł: "l" } },
  };

  it("accepts the plain letter for the folded one, in either case", () => {
    assert.ok(accepts(folded, "pl", ["chłopiec"], "chlopiec"));
    assert.ok(accepts(folded, "pl", ["Łódź"], "Lodz"));
    assert.ok(accepts(folded, "pl", ["chlopiec"], "chłopiec"));
  });

  it("only folds when diacritics are optional", () => {
    const strict = { ...folded, ignoreDiacritics: false };

    assert.ok(!accepts(strict, "pl", ["chłopiec"], "chlopiec"));
    assert.ok(accepts(strict, "pl", ["chłopiec"], "chłopiec"));
  });

  it("only applies in the language it is set for", () => {
    assert.ok(!accepts(folded, "en", ["chłopiec"], "chlopiec"));
  });

  it("follows the pack's case setting", () => {
    assert.ok(!accepts(folded, "pl", ["Łódź"], "lodz"));
  });
});

describe("letters typed as two letters", () => {
  const de: MatchingSettings = {
    ignoreDiacritics: true,
    foldLetters: { de: { ä: "ae", ö: "oe", ü: "ue", ß: "ss" } },
  };
  const nfd = (s: string) => s.normalize("NFD");

  it("accepts the letter or its two-letter spelling", () => {
    assert.ok(accepts(de, "de", ["Mädchen"], "Mädchen"));
    assert.ok(accepts(de, "de", ["Mädchen"], "Maedchen"));
    assert.ok(accepts(de, "de", ["Mädchen"], "maedchen"));
    assert.ok(accepts(de, "de", ["Straße"], "Strasse"));
    assert.ok(accepts(de, "de", ["Strasse"], "Straße"));
    assert.ok(accepts(de, "de", ["Tür"], "Tuer"));
    assert.ok(accepts(de, "de", ["schön"], "schoen"));
  });

  it("folds decomposed letters, in either case", () => {
    assert.ok(accepts(de, "de", [nfd("Mädchen")], "Maedchen"));
    assert.ok(accepts(de, "de", ["Mädchen"], nfd("Mädchen")));
    assert.ok(accepts(de, "de", ["Übung"], "UEBUNG"));
    assert.ok(accepts(de, "de", [nfd("Übung")], "uebung"));
    assert.ok(accepts(de, "de", ["Übung"], nfd("ÜBUNG")));
    assert.ok(accepts(de, "de", ["Öl"], "Oel"));
  });

  it("doesn't take the bare vowel for the letter", () => {
    assert.ok(!accepts(de, "de", ["Mädchen"], "Madchen"));
    assert.ok(!accepts(de, "de", ["schön"], "schon"));
    assert.ok(!accepts(de, "de", ["schon"], "schön"));
    assert.ok(!accepts(de, "de", [nfd("schön")], "schon"));
  });

  it("still strips other accents", () => {
    assert.ok(accepts(de, "de", ["Café"], "Cafe"));
  });

  it("only applies in the language it is set for", () => {
    assert.ok(!accepts(de, "en", ["Mädchen"], "Maedchen"));
    assert.ok(accepts(de, "en", ["Mädchen"], "Madchen"));
  });
});

describe("Polish answers", () => {
  it("makes diacritics and case optional, ł included", () => {
    for (const [answer, given] of [
      ["żółw", "zolw"],
      ["dziękuję", "dziekuje"],
      ["chłopiec", "chlopiec"],
      ["chłopiec", "CHŁOPIEC"],
      ["chłopiec", "Chlopiec"],
      ["łódź", "LODZ"],
    ]) {
      assert.ok(accepts(pl, "pl", [answer], given), given);
    }
  });

  it("compares in NFC, so a decomposed letter matches the composed one", () => {
    assert.ok(accepts(pl, "pl", ["żółw"], "z\u0307o\u0301\u0142w"));
  });

  it("keeps the letters themselves", () => {
    assert.ok(!accepts(pl, "pl", ["chłopiec"], "chopiec"));
    assert.ok(!accepts(pl, "pl", ["kot"], "kat"));
  });

  it("ignores English articles and verb markers", () => {
    for (const given of ["cat", "a cat", "the cat"]) {
      assert.ok(accepts(pl, "en", ["cat"], given), given);
    }

    for (const given of ["do", "to do", "make"]) {
      assert.ok(accepts(pl, "en", ["to do", "to make"], given), given);
    }
  });
});

describe("clarifiers", () => {
  it("accepts the answer with or without its clarifier", () => {
    for (const given of [
      "lose",
      "to lose",
      "To Lose",
      "lose (an item)",
      "to lose (an item)",
    ]) {
      assert.ok(accepts(ko, "en", ["to lose (an item)"], given), given);
    }

    for (const given of ["heart", "the heart", "heart (organ)"]) {
      assert.ok(accepts(ko, "en", ["heart (organ)"], given), given);
    }
  });

  it("accepts a Korean word's plain meaning, clarifier and all", () => {
    const eunhaeng = koWords.find((w) => w.id === "은행.bank");

    assert.ok(eunhaeng);
    assert.equal(eunhaeng.base[0], "bank (money)");

    for (const given of ["bank", "bank (money)"]) {
      assert.ok(accepts(ko, "en", eunhaeng.base, given), given);
    }
  });

  it("accepts a Polish word's plain meaning, comma clarifier and all", () => {
    const numer = plWords.find((w) => w.id === "numer.number");

    assert.ok(numer);
    assert.equal(numer.base[0], "number (phone, room)");

    for (const given of ["number", "number (phone, room)"]) {
      assert.ok(accepts(pl, "en", numer.base, given), given);
    }
  });

  it("accepts a Chinese word's plain meaning, clarifier and all", () => {
    const xinku = zhWords.find((w) => w.id === "辛苦.hard");

    assert.ok(xinku);
    assert.equal(xinku.base[0], "hard (tiring)");

    for (const given of ["hard", "hard (tiring)"]) {
      assert.ok(accepts(zh, "en", xinku.base, given), given);
    }
  });

  it("accepts a Japanese word's plain meaning, clarifier and all", () => {
    const yugata = jaWords.find((w) => w.id === "夕方.evening");

    assert.ok(yugata);
    assert.equal(yugata.base[0], "evening (dusk)");

    for (const given of ["evening", "evening (dusk)"]) {
      assert.ok(accepts(ja, "en", yugata.base, given), given);
    }
  });

  it("accepts a Spanish word's plain meaning, clarifier and all", () => {
    const lagrima = esWords.find((w) => w.id === "la-lágrima.tear");

    assert.ok(lagrima);
    assert.equal(lagrima.base[0], "tear (crying)");

    for (const given of ["tear", "tear (crying)", "teardrop"]) {
      assert.ok(accepts(es, "en", lagrima.base, given), given);
    }
  });

  it("doesn't accept the clarifier alone, or a different one", () => {
    for (const given of [
      "an item",
      "(an item)",
      "lose (a game)",
      "lose an item",
    ]) {
      assert.ok(!accepts(ko, "en", ["to lose (an item)"], given), given);
    }

    for (const given of [
      "(what something is)",
      "what something is",
      "to be (a state)",
    ]) {
      assert.ok(
        !accepts(es, "en", ["to be (what something is)"], given),
        given,
      );
    }
  });

  it("works when the pack ignores punctuation", () => {
    const loose: MatchingSettings = {
      ignorePunctuation: true,
      ignoreWordClassMarkers: { en: ["to be", "to", "be"] },
    };

    for (const given of [
      "be",
      "to be",
      "to be (permanent)",
      "be (permanent)",
    ]) {
      assert.ok(accepts(loose, "en", ["to be (permanent)"], given), given);
    }

    for (const given of ["permanent", "(permanent)"]) {
      assert.ok(!accepts(loose, "en", ["to be (permanent)"], given), given);
    }
  });

  it("keeps the elided forms of the plain answer", () => {
    for (const given of ["l'eau", "leau", "eau", "l'eau (to drink)"]) {
      assert.ok(accepts(fr, "fr", ["l'eau (to drink)"], given), given);
    }
  });

  it("keeps the clarifier when grouping words by prompt", () => {
    assert.notEqual(
      normalizeAnswer("heart (organ)", ko, "en"),
      normalizeAnswer("heart (feelings)", ko, "en"),
    );
  });
});

describe("NFKC matching", () => {
  const nfkc: MatchingSettings = { normalization: "NFKC" };

  it("folds half-width and full-width forms", () => {
    assert.ok(accepts(nfkc, "ja", ["カ"], "ｶ"));
    assert.ok(accepts(nfkc, "ja", ["ガム"], "ｶﾞﾑ"));
    assert.ok(accepts(nfkc, "en", ["cat"], "ｃａｔ"));
  });

  it("keeps hiragana and katakana apart", () => {
    assert.ok(!accepts(nfkc, "ja", ["カ"], "か"));
  });
});

describe("Japanese answers", () => {
  it("folds half-width katakana and full-width letters", () => {
    assert.ok(accepts(ja, "ja", ["コーヒー"], "ｺｰﾋｰ"));
    assert.ok(accepts(ja, "en", ["cat"], "ｃａｔ"));
  });

  it("takes the written form or the reading, never romaji", () => {
    assert.ok(accepts(ja, "ja", ["食べる", "たべる"], "食べる"));
    assert.ok(accepts(ja, "ja", ["食べる", "たべる"], "たべる"));
    assert.ok(!accepts(ja, "ja", ["食べる", "たべる"], "taberu"));
  });

  it("ignores English articles and verb markers", () => {
    assert.ok(accepts(ja, "en", ["to eat"], "eat"));
    assert.ok(accepts(ja, "en", ["cat"], "a cat"));
  });
});

describe("Chinese answers", () => {
  it("folds full-width letters and the ideographic space", () => {
    assert.ok(accepts(zh, "en", ["cat"], "ｃａｔ"));
    assert.ok(accepts(zh, "zh-CN", ["你好"], "你好\u3000"));
  });

  it("takes the characters, never the pinyin", () => {
    assert.ok(accepts(zh, "zh-CN", ["猫"], "猫"));
    assert.ok(!accepts(zh, "zh-CN", ["猫"], "māo"));
    assert.ok(!accepts(zh, "zh-CN", ["猫"], "mao"));
  });

  it("ignores English articles and verb markers", () => {
    assert.ok(accepts(zh, "en", ["to eat"], "eat"));
    assert.ok(accepts(zh, "en", ["cat"], "a cat"));
  });
});

/** Every string in a pack's content, however deep. */
const strings = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : typeof value === "object" && value !== null
      ? Object.values(value).flatMap(strings)
      : [];

describe("case without the locale", () => {
  // Matching cases text with `toLowerCase`, not `toLocaleLowerCase(lang)`,
  // which costs about 1 ms a call on Android's Hermes (#1116). They differ
  // only for Turkish, Azeri and Lithuanian; a pack teaching one of those
  // fails here and needs locale casing again.
  it("cases every pack's text as its languages' locales would", async () => {
    for (const meta of listPacks()) {
      const pack = await loadPack(meta.id);
      const texts = strings(pack);

      for (const lang of [meta.target.code, meta.base.code]) {
        const differs = texts.find(
          (t) =>
            t.toLowerCase() !== t.toLocaleLowerCase(lang) ||
            t.toUpperCase() !== t.toLocaleUpperCase(lang),
        );

        assert.equal(differs, undefined, `${meta.id} in ${lang}`);
      }
    }
  });
});

describe("splitTrailingClarifier", () => {
  it("parts a meaning from the clarifier after it", () => {
    assert.deepEqual(splitTrailingClarifier("ticket (for a flight)"), {
      meaning: "ticket",
      clarifier: "(for a flight)",
    });
  });

  it("keeps a meaning with no clarifier whole", () => {
    assert.deepEqual(splitTrailingClarifier("to push"), {
      meaning: "to push",
      clarifier: "",
    });
  });

  it("leaves a bracket that isn't at the end in the meaning, so no word of it is taken for the note", () => {
    assert.deepEqual(splitTrailingClarifier("a (small) room"), {
      meaning: "a (small) room",
      clarifier: "",
    });
  });

  it("keeps a text that is only a bracket as the meaning", () => {
    assert.deepEqual(splitTrailingClarifier("(plural)"), {
      meaning: "(plural)",
      clarifier: "",
    });
  });
});
