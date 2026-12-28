import type {
  SaidPrompt,
  SayNumber,
} from "@fluency-arcade/core/game/minigames/numbers/numberPrompts";

/**
 * How Numbers says its prompts in a language: the browser's own date, time
 * and money formatting, nothing hand-written (ADR 0029); a pack with a
 * number spelling writes its prompts out instead (ADR 0034). A time is hour and
 * minute (오후 3:45, 15:45); a date is month and day of `year` (12월 14일, 14 de
 * diciembre); a price is a whole amount in its currency (₩3,000, 45 €). Core
 * can't do this: Hermes lacks parts of `Intl`. Core says a sum itself.
 */
export function numberSayer(
  code: string,
  year: number,
  /** The pack's currency; a pack without one deals no prices. */
  currency?: string,
): SayNumber {
  const clock = new Intl.DateTimeFormat(code, {
    hour: "numeric",
    minute: "numeric",
  });
  const day = new Intl.DateTimeFormat(code, { month: "long", day: "numeric" });
  // Whole amounts only: no cents shown, 45 € rather than 45,00 €.
  const money =
    currency &&
    new Intl.NumberFormat(code, {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
    });
  const { hourCycle } = clock.resolvedOptions();
  const twelveHour = hourCycle === "h11" || hourCycle === "h12";

  return (prompt: SaidPrompt) => {
    switch (prompt.kind) {
      case "time":
        return {
          text: clock.format(new Date(year, 0, 1, prompt.hour, prompt.minute)),
          twelveHour,
        };
      case "date":
        return {
          text: day.format(new Date(year, prompt.month - 1, prompt.day)),
          twelveHour: false,
        };
      case "price":
        if (!money) {
          throw new Error(`No currency to say a price in ${code}`);
        }

        return { text: money.format(prompt.amount), twelveHour: false };
    }
  };
}
