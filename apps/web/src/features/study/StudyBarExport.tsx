"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { useMenuScreen } from "../../components/MenuScreen";
import { AnkiExportButton } from "./AnkiExportButton";

import s from "./study.module.css";

/**
 * The Anki export, in the study screen's top bar (#1090): the
 * export of every Wordbook item for an account, disabled while its
 * Wordbook is empty (`items`; null when the shelf didn't load), and for a
 * guest its empty place, so the bar matches the skeleton's. A failed
 * export's line hangs under it.
 */
export function StudyBarExport({ items }: { items: number | null }) {
  const t = useTranslations();
  const { pack, account } = useMenuScreen();
  const [exportFailed, setExportFailed] = useState(false);

  return (
    <span className={s.barExport}>
      {account.user != null ? (
        <AnkiExportButton
          pack={pack}
          empty={items === 0}
          onFail={setExportFailed}
        />
      ) : (
        <span
          className={`${s.ankiExport} ${s.ankiExportPlace}`}
          aria-hidden="true"
        />
      )}
      {exportFailed && (
        <span className={s.exportFailed} role="alert">
          {t("study.ankiExportError")}
        </span>
      )}
    </span>
  );
}
