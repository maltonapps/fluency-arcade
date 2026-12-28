/**
 * Unit tests for the Wordbook group counts screen readers hear: a count of 1
 * reads in the singular, any other in the plural, and a filtered count names
 * how many match of how many in all.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { en, type InterfaceText } from "@fluency-arcade/core/i18n/en";
import { createTranslator } from "use-intl";

const messages: InterfaceText = en;
const t = createTranslator({ locale: "en", messages });

describe("Wordbook group count aria labels", () => {
  it("reads a group's count as one item or many", () => {
    assert.equal(t("wordbook.groupCountAria", { n: 1 }), "1 item");
    assert.equal(t("wordbook.groupCountAria", { n: 12 }), "12 items");
  });

  it("reads a filtered count as how many of how many items", () => {
    assert.equal(
      t("wordbook.groupFilteredAria", { n: 3, total: 12 }),
      "3 of 12 items",
    );
    assert.equal(
      t("wordbook.groupFilteredAria", { n: 1, total: 1 }),
      "1 of 1 item",
    );
  });
});
