/*
 * Writes the Anki export as an `.apkg` deck: a zip holding `collection.anki2`
 * (a legacy schema-11 Anki collection in SQLite, which every Anki client
 * imports) and an empty `media` list. The collection's fixed parts, ported
 * from genanki, are in `ankiCollection.ts`; field text is in `ankiFields.ts`.
 */
import { GAME_NAME } from "@fluency-arcade/core/config/game";
import {
  GAP_MARKER,
  type LanguagePack,
} from "@fluency-arcade/core/packs/types";
import JSZip from "jszip";
import type { SqlJsStatic } from "sql.js";

import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";

import {
  COLLECTION_CONF,
  DECK_OPTIONS,
  DEFAULT_DECK,
  noteType,
  SCHEMA,
} from "./ankiCollection.ts";
import {
  ankiCards,
  ankiDeckName,
  type ExportEntry,
  localDate,
} from "./ankiExport.ts";
import {
  checksum,
  clozeOrds,
  escape,
  flat,
  html,
  plain,
} from "./ankiFields.ts";

/**
 * The two note types' ids, shared by every pack so a re-import reuses them
 * instead of adding copies. Chosen once in 2^30..2^31 (as genanki
 * recommends): never change them, even if the fields or templates change.
 */
export const ITEM_NOTE_TYPE_ID = 1734062917;
export const GAP_NOTE_TYPE_ID = 1734062918;

/**
 * A pack's deck id, from its pack id so renaming the language keeps the deck.
 * The seed is the game's first name and never follows GAME_NAME, so decks
 * exported before a rename keep their id and Anki renames them on import.
 */
export function ankiDeckId(pack: LanguagePack): number {
  // FNV-1a, 32-bit, over the UTF-8 bytes. Hand-written because the id must
  // be synchronous and stable forever, and the platform's only hash
  // (crypto.subtle) is async; a few lines don't earn a dependency.
  let hash = 0x811c9dc5;

  for (const byte of new TextEncoder().encode(
    `word-duel:deck:${pack.meta.id}`,
  )) {
    hash = Math.imul(hash ^ byte, 0x01000193) >>> 0;
  }

  return 2 ** 30 + (hash % 2 ** 30);
}

/** The front of a gap card, on the gap note type. */
const CLOZE_FRONT =
  "<div class=text>{{cloze:Text}}</div><div class=translation>{{Translation}}</div>";

/**
 * The `.apkg` bytes for the Wordbook's entries: item cards on the
 * `<game name>` note type and gap cards on `<game name> Cloze`, in the deck
 * `<game name>::<target language>`. `SQL` is an initialised sql.js, brought
 * by the caller so the browser and the tests each load their own.
 */
export async function buildApkg(
  pack: LanguagePack,
  entries: readonly ExportEntry[],
  now: Date,
  SQL: SqlJsStatic,
  /** The interface text, for the note type's and the deck's names. */
  t: Translator,
): Promise<Uint8Array> {
  const { items, gaps } = ankiCards(pack, entries);
  const ms = now.getTime();
  const secs = Math.floor(ms / 1000);
  const deckId = ankiDeckId(pack);

  const notes = [
    ...items.map((c) => ({
      ...c,
      mid: ITEM_NOTE_TYPE_ID,
      fields: [html(c.front), html(c.back)],
    })),
    ...gaps.map((c) => {
      const [before, ...after] = flat(c.sentence).split(GAP_MARKER);
      const text = `${escape(before)}{{c1::${html(c.answer)}}}${escape(after.join(GAP_MARKER))}`;

      return {
        ...c,
        mid: GAP_NOTE_TYPE_ID,
        fields: [text, html(c.translation), html(c.backExtra)],
      };
    }),
  ];

  const models = {
    [ITEM_NOTE_TYPE_ID]: noteType(
      ITEM_NOTE_TYPE_ID,
      GAME_NAME,
      0,
      ["Front", "Back"],
      {
        name: "Card 1",
        qfmt: "<div class=front>{{Front}}</div>",
        afmt: "{{FrontSide}}<hr id=answer>{{Back}}",
      },
      secs,
      deckId,
    ),
    [GAP_NOTE_TYPE_ID]: noteType(
      GAP_NOTE_TYPE_ID,
      t("wordbook.ankiClozeType", { game: GAME_NAME }),
      1,
      ["Text", "Translation", "Back Extra"],
      {
        name: "Cloze",
        qfmt: CLOZE_FRONT,
        afmt: `${CLOZE_FRONT}<hr id=answer><div class=extra>{{Back Extra}}</div>`,
      },
      secs,
      deckId,
    ),
  };
  const decks = {
    "1": DEFAULT_DECK,
    [deckId]: {
      id: deckId,
      name: ankiDeckName(pack),
      desc: t("wordbook.ankiDeckDesc", {
        game: GAME_NAME,
        date: localDate(now),
      }),
      mod: secs,
      usn: -1,
      dyn: 0,
      conf: 1,
      collapsed: false,
      extendNew: 0,
      extendRev: 50,
      newToday: [0, 0],
      revToday: [0, 0],
      lrnToday: [0, 0],
      timeToday: [0, 0],
    },
  };

  const db = new SQL.Database();

  try {
    db.run(SCHEMA);
    db.run(
      "INSERT INTO col VALUES (1, ?, ?, ?, 11, 0, 0, 0, ?, ?, ?, ?, '{}')",
      [
        secs,
        ms,
        ms,
        JSON.stringify(COLLECTION_CONF),
        JSON.stringify(models),
        JSON.stringify(decks),
        JSON.stringify(DECK_OPTIONS),
      ],
    );
    // Note and card ids only need to be unique in the file: Anki matches notes by guid.
    let cardId = ms + notes.length;

    for (const [i, note] of notes.entries()) {
      const noteId = ms + i;
      const sortField = plain(note.fields[0]);

      db.run("INSERT INTO notes VALUES (?, ?, ?, ?, -1, ?, ?, ?, ?, 0, '')", [
        noteId,
        note.guid,
        note.mid,
        secs,
        ` ${note.tags.join(" ")} `,
        note.fields.join("\x1f"),
        sortField,
        await checksum(sortField),
      ]);
      const ords =
        note.mid === GAP_NOTE_TYPE_ID ? clozeOrds(note.fields[0]) : [0];

      for (const ord of ords) {
        // New cards, due in ORDER.
        db.run(
          "INSERT INTO cards VALUES (?, ?, ?, ?, ?, -1, 0, 0, ?, 0, 0, 0, 0, 0, 0, 0, 0, '')",
          [cardId++, noteId, deckId, ord, secs, i + 1],
        );
      }
    }

    const zip = new JSZip();

    zip.file("collection.anki2", db.export());
    zip.file("media", "{}");

    return await zip.generateAsync({
      type: "uint8array",
      compression: "DEFLATE",
    });
  } finally {
    db.close();
  }
}
