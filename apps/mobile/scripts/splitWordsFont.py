"""
Splits the words font for the browser: `assets/fonts/FluencyWords-Regular.ttf`
is 2 MB, nearly all of it Hangul, so a page would wait for letters it never
shows. Each part goes to `public/fonts/` and `src/theme/fonts.css` tells the
browser which letters it holds, so it reads only the parts a screen draws. The
two Pixelify Sans weights go there too, as woff2.

The Hangul is parted as Google Fonts parts Jua: letters used together, in the
same part. Run it once, by hand, when a font changes, and commit what it
writes (it isn't part of a build):

    uvx --from fonttools --with brotli python apps/mobile/scripts/splitWordsFont.py <jua.css>

jua.css is https://fonts.googleapis.com/css2?family=Jua as a browser gets it.
"""

import re
import sys
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

MOBILE = Path(__file__).resolve().parent.parent
WORDS = MOBILE / "assets/fonts/FluencyWords-Regular.ttf"
PIXEL = MOBILE / "node_modules/@expo-google-fonts/pixelify-sans"
OUT = MOBILE / "public/fonts"
CSS = MOBILE / "src/theme/fonts.css"
# The app's names for the pixel font (`fonts` in `src/theme/theme.ts`), and each one's file.
PIXEL_FONTS = {
    "PixelifySans_400Regular": "400Regular/PixelifySans_400Regular.ttf",
    "PixelifySans_700Bold": "700Bold/PixelifySans_700Bold.ttf",
}


def face(family: str, file: str, letters: set[int] | None = None) -> str:
    """One @font-face. The text waits for its font (`block`), as the phone app does, so no letter changes shape."""
    ranges = f"  unicode-range: {css_ranges(letters)};\n" if letters else ""

    return (
        "@font-face {\n"
        f'  font-family: "{family}";\n'
        f'  src: url("/fonts/{file}") format("woff2");\n'
        "  font-display: block;\n"
        f"{ranges}}}\n"
    )


def css_ranges(letters: set[int]) -> str:
    runs: list[list[int]] = []

    for letter in sorted(letters):
        if runs and letter == runs[-1][1] + 1:
            runs[-1][1] = letter
        else:
            runs.append([letter, letter])

    return ", ".join(
        f"U+{a:04x}" if a == b else f"U+{a:04x}-{b:04x}" for a, b in runs
    )


def google_parts(css: str) -> list[set[int]]:
    """The letters of each of Google's parts, in its file's order."""
    parts = []

    for ranges in re.findall(r"unicode-range: ([^;]+);", css):
        letters: set[int] = set()

        for part in ranges.split(","):
            first, _, last = part.strip().removeprefix("U+").partition("-")
            letters |= set(range(int(first, 16), int(last or first, 16) + 1))

        parts.append(letters)

    return parts


def save_part(letters: set[int], file: str) -> None:
    font = TTFont(WORDS, recalcTimestamp=False)
    options = Options(layout_features=["*"])
    subsetter = Subsetter(options)
    subsetter.populate(unicodes=letters)
    subsetter.subset(font)
    font.flavor = "woff2"
    font.save(OUT / file)


def main(css_path: str) -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    faces = []

    for family, path in PIXEL_FONTS.items():
        font = TTFont(PIXEL / path, recalcTimestamp=False)
        font.flavor = "woff2"
        font.save(OUT / f"{family}.woff2")
        faces.append(face(family, f"{family}.woff2"))

    left = set(TTFont(WORDS).getBestCmap())
    # Every Latin letter, accents and punctuation included, is one part: nearly every screen draws some.
    latin = {letter for letter in left if letter < 0x1100 or 0x2000 <= letter < 0x2E80}
    left -= latin
    parts = [latin]

    for wanted in google_parts(Path(css_path).read_text()):
        part = wanted & left

        if part:
            parts.append(part)
            left -= part

    if left:
        parts.append(left)

    for i, part in enumerate(parts):
        file = f"FluencyWords-{i}.woff2"
        save_part(part, file)
        faces.append(face("FluencyWords", file, part))

    CSS.write_text(
        "/* Written by scripts/splitWordsFont.py: run it again, don't edit this. */\n\n"
        + "\n".join(faces)
    )


if __name__ == "__main__":
    main(sys.argv[1])
