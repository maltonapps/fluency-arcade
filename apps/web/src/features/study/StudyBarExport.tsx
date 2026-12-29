"use client";

import { loadWordbookAll } from "@/server/reads";

import { AnkiExportButton } from "@fluency-arcade/web-ui/features/anki/AnkiExportButton.tsx";

import { useMenuScreen } from "../../components/MenuScreen";
import { SQL_WASM_URL } from "./sqlWasm";

import s from "./study.module.css";

/** Every Wordbook item, read when the export is tapped. */
async function readEntries(packId: string) {
  const entries = await loadWordbookAll(packId);

  if (!entries) {
    throw new Error("The Wordbook list didn't load for the Anki export.");
  }

  return entries;
}

/**
 * The Anki export, in the study screen's top bar (#1090): the
 * export of every Wordbook item for an account, disabled while its
 * Wordbook is empty (`items`; null when the shelf didn't load), and for a
 * guest its empty place, so the bar matches the skeleton's.
 */
export function StudyBarExport({ items }: { items: number | null }) {
  const { pack, account } = useMenuScreen();
  const packId = pack.meta.id;

  return account.user != null ? (
    <AnkiExportButton
      packId={packId}
      empty={items === 0}
      entries={() => readEntries(packId)}
      wasmUrl={SQL_WASM_URL}
      className={s.barExport}
      buttonClass={s.ankiExport}
      failedClass={s.exportFailed}
    />
  ) : (
    <span className={s.barExport}>
      <span
        className={`${s.ankiExport} ${s.ankiExportPlace}`}
        aria-hidden="true"
      />
    </span>
  );
}
