/**
 * What a player types into Ticket office's answer boxes, as digits.
 * Relative imports keep it loadable by `node --test`.
 */
import type { NumberKind } from "../../types.ts";
import { isOpenBox, NUMBER_DIGITS } from "./numberPrompts.ts";

/** The most digits the open box takes: more than any sum, price or count, so it never hints at the length. */
const OPEN_BOX_DIGITS = 7;

/**
 * The digits a player typed into the answer boxes, no more than they take.
 * Full-width digits (１５４５, from a Japanese keyboard in hiragana mode)
 * count as their ASCII ones. In a time or a date anything but a letter or a
 * space (`3:30`, `8/10`, `3時30分`) separates the pairs: after a single digit
 * it puts a 0 before that digit, else it adds nothing, as the boxes draw
 * their own (#1392). A sum, a price or a count drops its commas.
 */
export function typedDigits(value: string, kind: NumberKind): string {
  const ascii = value.replace(/[０-９]/g, (digit) =>
    String.fromCharCode(digit.charCodeAt(0) - 0xfee0),
  );

  if (isOpenBox(kind)) {
    return ascii.replace(/\D/g, "").slice(0, OPEN_BOX_DIGITS);
  }

  let digits = "";

  for (const char of ascii.replace(/[a-z\s]/gi, "")) {
    if (/\d/.test(char)) {
      digits += char;
    } else if (digits.length % 2 === 1) {
      digits = `${digits.slice(0, -1)}0${digits.slice(-1)}`;
    }
  }

  return digits.slice(0, NUMBER_DIGITS);
}

/** The digits as answered with ENTER: a date's one digit in the second pair is that number, 10/8 being 10/08 (#1392). */
export const answeredDigits = (digits: string, kind: NumberKind): string =>
  kind === "date" && digits.length === NUMBER_DIGITS - 1
    ? `${digits.slice(0, 2)}0${digits.slice(2)}`
    : digits;
