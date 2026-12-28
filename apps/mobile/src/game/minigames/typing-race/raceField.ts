/**
 * Reading Typing race's hidden input. The field is never rewritten while the
 * player types (a rewrite can land after their next key and hand a finished
 * word in twice), so its text only grows, and the run is given what is new.
 * A plain function with no React; loadable by `node --test`.
 */

/**
 * What the run hasn't had yet of the field's `value`, `used` characters of
 * which were already finished words: the words a space has finished since,
 * and the word still being typed. `used` comes back moved past the last
 * space. Deleting back into a finished word brings none of it back. While
 * the keyboard is `composing` a syllable nothing is finished (`splitTyped`),
 * so nothing is used up: a Mac's Korean keyboard joins Space to the syllable.
 */
export function freshText(
  value: string,
  used: number,
  composing = "",
): { fresh: string; used: number } {
  const from = Math.min(used, value.length);
  const fresh = value.slice(from);

  if (composing) {
    return { fresh, used: from };
  }

  // The word still being typed is what follows the last space.
  const rest = /\S*$/u.exec(fresh)?.[0] ?? "";

  return { fresh, used: from + fresh.length - rest.length };
}
