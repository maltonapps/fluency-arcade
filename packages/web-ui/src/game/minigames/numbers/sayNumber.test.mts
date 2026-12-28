/**
 * Unit tests for how Numbers says a number prompt: the browser's own
 * formatting in the pack's language (Node has the same full ICU data).
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { numberSayer } from "./sayNumber.ts";

const time = { kind: "time", hour: 15, minute: 45 } as const;
const date = { kind: "date", month: 12, day: 14 } as const;

describe("numberSayer", () => {
  it("says a time as the language's clock does", () => {
    assert.deepEqual(numberSayer("ko", 2026)(time), {
      text: "오후 3:45",
      twelveHour: true,
    });
    assert.deepEqual(numberSayer("es", 2026)(time), {
      text: "15:45",
      twelveHour: false,
    });
  });

  it("says a date as month and day only", () => {
    assert.equal(numberSayer("ko", 2026)(date).text, "12월 14일");
    assert.equal(numberSayer("es", 2026)(date).text, "14 de diciembre");
    assert.equal(numberSayer("pl", 2026)(date).text, "14 grudnia");
  });

  it("says a price as a whole amount in its currency", () => {
    const price = (
      code: string,
      currency: "KRW" | "EUR" | "CNY",
      amount: number,
    ) =>
      numberSayer(code, 2026, currency)({ kind: "price", amount, currency })
        .text;

    assert.equal(price("ko", "KRW", 3000), "₩3,000");
    assert.equal(price("es", "EUR", 45), "45\u00a0€");
    assert.equal(price("zh", "CNY", 45), "¥45");
  });
});
