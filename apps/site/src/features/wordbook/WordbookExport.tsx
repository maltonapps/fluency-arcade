import type { KindBook } from "@fluency-arcade/core/features/wordbook/bookKinds";
import { LABELS } from "@fluency-arcade/core/features/wordbook/itemLabel";
import wasmUrl from "sql.js/dist/sql-wasm-browser.wasm?url";

import { AnkiExportButton } from "@fluency-arcade/web-ui/features/anki/AnkiExportButton.tsx";

import s from "./export.module.css";

/** The Anki export in the Wordbook's top bar: of every item the page has, whatever the search and filters show. */
export function WordbookExport({
  packId,
  book: { groups },
}: {
  packId: string;
  book: KindBook;
}) {
  const entries = LABELS.flatMap((label) => groups[label]);

  return (
    <AnkiExportButton
      // Another course's failed export isn't this one's.
      key={packId}
      packId={packId}
      empty={entries.length === 0}
      entries={() => entries}
      wasmUrl={wasmUrl}
      className={s.export}
      buttonClass={s.button}
      failedClass={s.failed}
    />
  );
}
