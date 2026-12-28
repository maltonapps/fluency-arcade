/**
 * Credits the packs and `package.json` can't give: every font the apps load, and the licence we use of a dual-licensed library.
 */

export interface FontCredit {
  /** The font's family name, e.g. "Jua". */
  family: string;
  licence: string;
  /** Where the font comes from. */
  url: string;
}

const OFL = "SIL Open Font License 1.1";

/** The pixel font, the words font, then the fill font. */
export const FONT_CREDITS: readonly FontCredit[] = [
  {
    family: "Pixelify Sans",
    licence: OFL,
    url: "https://fonts.google.com/specimen/Pixelify+Sans",
  },
  { family: "Jua", licence: OFL, url: "https://fonts.google.com/specimen/Jua" },
  {
    family: "Nunito",
    licence: OFL,
    url: "https://fonts.google.com/specimen/Nunito",
  },
];

/** The licence we use, by package name, where a library offers a choice. */
export const CHOSEN_LICENCES: Readonly<Record<string, string>> = {
  jszip: "MIT",
};
