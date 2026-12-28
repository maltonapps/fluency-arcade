"""
Makes the mobile app's words font, `assets/fonts/FluencyWords-Regular.ttf`:
Jua with the letters it lacks (accents, ¿ ¡, typographic quotes and dashes)
added from Nunito ExtraBold, the website's fill font, at the website's size
match (`apps/web/src/fonts/fill.ts`, ADR 0003). React Native can't fall back
letter by letter, so the app needs both in one file (#1330).

Run it once, by hand, when either font changes, and commit the file (it
isn't part of a build, and fontTools isn't a project dependency):

    uvx --from fonttools --with brotli python apps/mobile/scripts/joinWordsFont.py <Jua-Regular.ttf>

Jua-Regular.ttf is Google Fonts' file (github.com/google/fonts, `ofl/jua`);
the fill font is read from the website's folder.

Jua's own tables stay as they are: its letters, kerning and line metrics, and
the box its head table gives (Android pads a text's first and last line from
it), so nothing Jua draws moves. The joined font has its own name, as the
Open Font License asks of a changed font; both licences sit beside it.
"""

import sys
from pathlib import Path

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.roundingPen import RoundingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

MOBILE = Path(__file__).resolve().parent.parent
FILL = MOBILE.parent.parent / "packages/web-ui/src/fonts/Nunito-ExtraBold-fill.woff2"
OUT = MOBILE / "assets/fonts/FluencyWords-Regular.ttf"
# The website's `size-adjust` for the fill font.
SCALE = 0.954
FAMILY = "Fluency Words"
POSTSCRIPT = "FluencyWords-Regular"
NAMES = {
    0: "Copyright 2018 The Jua Project Authors; "
    "Copyright 2014 The Nunito Project Authors (https://github.com/googlefonts/nunito)",
    1: FAMILY,
    3: f"{POSTSCRIPT};Jua+NunitoExtraBold",
    4: f"{FAMILY} Regular",
    6: POSTSCRIPT,
}


def main(jua_path: str) -> None:
    # Without a new time stamp, so the same two fonts always give the same file.
    jua = TTFont(jua_path, recalcTimestamp=False)
    fill = TTFont(FILL)

    if jua["head"].unitsPerEm != fill["head"].unitsPerEm:
        sys.exit("The two fonts have different units per em.")

    fill_cmap = fill.getBestCmap()
    shared = set(jua.getBestCmap()) & set(fill_cmap)

    if shared:
        sys.exit(f"Both fonts have {sorted(map(chr, shared))}: the fill must hold none of Jua's letters.")

    box = {k: getattr(jua["head"], k) for k in ("xMin", "yMin", "xMax", "yMax")}
    extents = {
        k: getattr(jua["hhea"], k)
        for k in ("advanceWidthMax", "minLeftSideBearing", "minRightSideBearing", "xMaxExtent")
    }
    glyphs = fill.getGlyphSet()
    added: dict[int, str] = {}

    for code, name in sorted(fill_cmap.items()):
        # Accented letters are made of parts in Nunito: drawn out whole, scaled, as one plain glyph.
        drawn = DecomposingRecordingPen(glyphs)
        glyphs[name].draw(drawn)
        pen = TTGlyphPen(None)
        drawn.replay(RoundingPen(TransformPen(pen, (SCALE, 0, 0, SCALE, 0, 0))))
        glyph = pen.glyph()
        new = f"fill.{name}"
        jua["glyf"][new] = glyph
        glyph.recalcBounds(jua["glyf"])
        advance = round(fill["hmtx"][name][0] * SCALE)
        jua["hmtx"][new] = (advance, getattr(glyph, "xMin", 0))
        added[code] = new

    # The glyf table listed each new glyph as it took it.
    jua.setGlyphOrder(jua["glyf"].glyphOrder)

    for table in jua["cmap"].tables:
        if table.isUnicode():
            table.cmap.update(added)

    for record in jua["name"].names:
        if record.nameID in NAMES:
            record.string = NAMES[record.nameID]

    OUT.parent.mkdir(parents=True, exist_ok=True)
    jua.save(OUT)

    # Saving measured the box again with the taller accented capitals in it: put Jua's back.
    joined = TTFont(OUT, recalcBBoxes=False, recalcTimestamp=False)

    for key, value in box.items():
        setattr(joined["head"], key, value)

    for key, value in extents.items():
        setattr(joined["hhea"], key, value)

    joined.save(OUT)
    print(f"{OUT.relative_to(MOBILE.parent.parent)}: Jua's {len(jua.getBestCmap()) - len(added)} characters and {len(added)} from the fill font.")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)

    main(sys.argv[1])
