import localFont from "next/font/local";

/**
 * The fill font: Nunito ExtraBold, which the browser uses per glyph for the
 * letters Jua lacks (accents, ¿ ¡, typographic quotes and dashes), ADR 0003.
 * Self-hosted (OFL, `Nunito-OFL.txt` beside it), subset to latin and latin-ext without
 * the letters Jua has, so plain text never draws in it while Jua loads.
 *
 * Sized to sit with Jua (cap heights match). Each override is Jua's metric
 * (ascent 0.8, descent 0.2, line gap 0.25) divided by the size adjust, so a
 * line keeps its height whichever font draws a letter. Not preloaded: only
 * accented letters need it, and a late swap moves nothing.
 */
export const fill = localFont({
  src: "../../../../packages/web-ui/src/fonts/Nunito-ExtraBold-fill.woff2",
  variable: "--font-fill",
  adjustFontFallback: false,
  preload: false,
  declarations: [
    { prop: "size-adjust", value: "95.4%" },
    { prop: "ascent-override", value: "83.86%" },
    { prop: "descent-override", value: "20.96%" },
    { prop: "line-gap-override", value: "26.21%" },
  ],
});
