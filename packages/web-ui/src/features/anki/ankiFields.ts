/*
 * Pack text as Anki note fields, and the values Anki derives from a field
 * (sort field, duplicate checksum, cloze card ords). Anki compares these
 * byte for byte, so each follows Anki's own rule rather than a library's.
 */
/** Pack text on one line: tabs and line breaks become one space, trimmed. */
export const flat = (text: string) => text.replace(/[\t\r\n]+/g, " ").trim();

/**
 * Plain text, HTML-escaped. Hand-written: the platform has no escape
 * function outside the DOM, and this also runs in Node tests.
 */
export function escape(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Pack text as an HTML field. */
export const html = (text: string) => escape(flat(text));

/** A field as Anki sorts and checksums it: tags stripped and our escapes undone. */
export function plain(field: string): string {
  return field
    .replace(/<[^>]*>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");
}

/** Anki's duplicate-check checksum: the first 8 hex digits of the field's SHA-1, as a number. */
export async function checksum(field: string): Promise<number> {
  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-1", new TextEncoder().encode(field)),
  );

  return (
    ((digest[0] << 24) | (digest[1] << 16) | (digest[2] << 8) | digest[3]) >>> 0
  );
}

/** The card ords a cloze note makes: one per distinct cloze number (c1 → 0), as genanki's `_cloze_cards`. */
export function clozeOrds(text: string): number[] {
  const ords = new Set<number>();

  for (const [, n] of text.matchAll(/\{\{c(\d+)::[\s\S]+?\}\}/g)) {
    if (Number(n) > 0) {
      ords.add(Number(n) - 1);
    }
  }

  return ords.size ? [...ords].sort((a, b) => a - b) : [0];
}
