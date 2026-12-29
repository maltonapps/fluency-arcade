/*
 * The fixed parts of the legacy schema-11 Anki collection inside an `.apkg`:
 * the SQLite schema, the default collection, deck and deck options JSON, and
 * the note type JSON. `ankiPackage.ts` fills them with the Wordbook's cards.
 *
 * Ported from the Python genanki (https://github.com/kerrickstaley/genanki),
 * under its MIT licence:
 *
 * The MIT License
 *
 * Copyright (c) 2017 Kerrick Staley.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */
export const SCHEMA = `
CREATE TABLE col (id integer primary key, crt integer not null, mod integer not null, scm integer not null,
  ver integer not null, dty integer not null, usn integer not null, ls integer not null, conf text not null,
  models text not null, decks text not null, dconf text not null, tags text not null);
CREATE TABLE notes (id integer primary key, guid text not null, mid integer not null, mod integer not null,
  usn integer not null, tags text not null, flds text not null, sfld integer not null, csum integer not null,
  flags integer not null, data text not null);
CREATE TABLE cards (id integer primary key, nid integer not null, did integer not null, ord integer not null,
  mod integer not null, usn integer not null, type integer not null, queue integer not null, due integer not null,
  ivl integer not null, factor integer not null, reps integer not null, lapses integer not null,
  left integer not null, odue integer not null, odid integer not null, flags integer not null, data text not null);
CREATE TABLE revlog (id integer primary key, cid integer not null, usn integer not null, ease integer not null,
  ivl integer not null, lastIvl integer not null, factor integer not null, time integer not null,
  type integer not null);
CREATE TABLE graves (usn integer not null, oid integer not null, type integer not null);
CREATE INDEX ix_notes_usn on notes (usn);
CREATE INDEX ix_cards_usn on cards (usn);
CREATE INDEX ix_revlog_usn on revlog (usn);
CREATE INDEX ix_cards_nid on cards (nid);
CREATE INDEX ix_cards_sched on cards (did, queue, due);
CREATE INDEX ix_revlog_cid on revlog (cid);
CREATE INDEX ix_notes_csum on notes (csum);
`;

export const COLLECTION_CONF = {
  activeDecks: [1],
  addToCur: true,
  collapseTime: 1200,
  curDeck: 1,
  curModel: "1425279151691",
  dueCounts: true,
  estTimes: true,
  newBury: true,
  newSpread: 0,
  nextPos: 1,
  sortBackwards: false,
  sortType: "noteFld",
  timeLim: 0,
};

export const DEFAULT_DECK = {
  collapsed: false,
  conf: 1,
  desc: "",
  dyn: 0,
  extendNew: 10,
  extendRev: 50,
  id: 1,
  lrnToday: [0, 0],
  mod: 1425279151,
  name: "Default",
  newToday: [0, 0],
  revToday: [0, 0],
  timeToday: [0, 0],
  usn: 0,
};

export const DECK_OPTIONS = {
  "1": {
    autoplay: true,
    id: 1,
    lapse: { delays: [10], leechAction: 0, leechFails: 8, minInt: 1, mult: 0 },
    maxTaken: 60,
    mod: 0,
    name: "Default",
    new: {
      bury: true,
      delays: [1, 10],
      initialFactor: 2500,
      ints: [1, 4, 7],
      order: 1,
      perDay: 20,
      separate: true,
    },
    replayq: true,
    rev: {
      bury: true,
      ease4: 1.3,
      fuzz: 0.05,
      ivlFct: 1,
      maxIvl: 36500,
      minSpace: 1,
      perDay: 100,
    },
    timer: 0,
    usn: 0,
  },
};

const LATEX_PRE =
  "\\documentclass[12pt]{article}\n\\special{papersize=3in,5in}\n\\usepackage[utf8]{inputenc}\n" +
  "\\usepackage{amssymb,amsmath}\n\\pagestyle{empty}\n\\setlength{\\parindent}{0in}\n\\begin{document}\n";
const LATEX_POST = "\\end{document}";

// Plain and not language-specific: the system font, and Anki's own colours
// so its night mode still works. Pack fonts stay in the game (ADR 0003).
const CSS = `.card { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-size: 20px; line-height: 1.5; text-align: center; }
.front { font-size: 2em; }
.text { font-size: 1.5em; }
.translation, .extra { font-size: 0.9em; opacity: 0.7; }
.translation { margin-top: 0.5em; }
.cloze { font-weight: bold; color: blue; }
.nightMode .cloze { color: lightblue; }`;

type Template = { name: string; qfmt: string; afmt: string };

/** One note type as the collection's `models` JSON holds it. */
export function noteType(
  id: number,
  name: string,
  type: 0 | 1,
  fields: string[],
  tmpl: Template,
  mod: number,
  did: number,
) {
  return {
    id,
    name,
    type,
    mod,
    usn: -1,
    sortf: 0,
    did,
    tmpls: [{ ...tmpl, ord: 0, bqfmt: "", bafmt: "", did: null }],
    flds: fields.map((f, ord) => ({
      name: f,
      ord,
      font: "Liberation Sans",
      size: 20,
      rtl: false,
      sticky: false,
      media: [],
    })),
    css: CSS,
    latexPre: LATEX_PRE,
    latexPost: LATEX_POST,
    latexsvg: false,
    tags: [],
    vers: [],
    // Card 0 exists when field 0 isn't empty (Anki ignores this for cloze types).
    req: [[0, "any", [0]]],
  };
}
