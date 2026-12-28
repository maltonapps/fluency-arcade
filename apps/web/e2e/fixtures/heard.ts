import { numberAnswer } from "@fluency-arcade/core/game/minigames/numbers/numberAnswer";
import {
  PRICE_AMOUNTS,
  type SaidPrompt,
} from "@fluency-arcade/core/game/minigames/numbers/numberPrompts";
import { listPacks, numberSpeller } from "@fluency-arcade/core/packs/index";
import { expect, type Page } from "@playwright/test";

/**
 * What the fake voice said last (the guest fixture keeps it in
 * `window.e2eSpoken`), "" before it says anything. The blank a first press
 * says to unlock speech (`speechUnlock.ts`) isn't a saying.
 */
export const lastSaid = (page: Page) =>
  page.evaluate(() =>
    "e2eSpoken" in window && Array.isArray(window.e2eSpoken)
      ? String(window.e2eSpoken.filter((s) => String(s).trim()).at(-1) ?? "")
      : "",
  );

/** The rate the fake voice said its last saying at. */
export const lastRate = (page: Page) =>
  page.evaluate(() =>
    "e2eRates" in window && Array.isArray(window.e2eRates)
      ? Number(window.e2eRates.at(-1))
      : 0,
  );

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Every prompt a pack with a number spelling writes out (#878), by its
 * words, with the digits the boxes show for it: a time on the clock the pack
 * spells, a date day then month, a sum's result and a price's amount. Built
 * from every pack registered with `numberSpeller`, so a new one needs nothing here.
 */
function spelledDigits(): Map<string, string> {
  const digits = new Map<string, string>();

  for (const meta of listPacks()) {
    const spell = numberSpeller(meta.id);

    if (!spell) {
      continue;
    }

    const add = (prompt: SaidPrompt) => {
      const said = spell(prompt);

      digits.set(said.text, numberAnswer(prompt, said.twelveHour).digits);
    };

    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute++) {
        add({ kind: "time", hour, minute });
      }
    }

    for (let month = 1; month <= 12; month++) {
      for (let day = 1; day <= 31; day++) {
        add({ kind: "date", month, day });
      }
    }

    if (meta.numbers) {
      for (let a = 1; a <= 100; a++) {
        for (let b = 1; b <= 100; b++) {
          const { plus, minus } = meta.numbers;

          digits.set(
            spell({ kind: "sum", a, opWord: plus, b }).text,
            String(a + b),
          );
          digits.set(
            spell({ kind: "sum", a, opWord: minus, b }).text,
            String(a - b),
          );
        }
      }
    }

    if (meta.currency) {
      const { min, max, step } = PRICE_AMOUNTS[meta.currency];

      for (let amount = min; amount <= max; amount += step) {
        add({ kind: "price", amount, currency: meta.currency });
      }
    }
  }

  return digits;
}

const SPELLED = spelledDigits();

/**
 * The digits of the prompt said last: a pack with a number spelling writes
 * each prompt out in words (las tres y cuarenta y cinco de la tarde, 1545;
 * 午後三時四十五分, 1545); a pack heard only says a time 15:45. Waits for the
 * first prompt: the boxes can be typed in just before it is said.
 */
export async function numberDigits(page: Page): Promise<string> {
  await expect.poll(() => lastSaid(page)).not.toBe("");

  const said = await lastSaid(page);
  const spelled = SPELLED.get(said);

  if (spelled) {
    return spelled;
  }

  const time = /^(\d+):(\d\d)$/.exec(said);

  if (!time) {
    throw new Error(`No digits for the prompt said: ${said}`);
  }

  return pad(Number(time[1])) + time[2];
}
