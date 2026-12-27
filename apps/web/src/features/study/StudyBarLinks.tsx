"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { useMenuScreen } from "../../components/MenuScreen";
import { AnkiExportButton } from "./AnkiExportButton";
import { ChevronIcon } from "./DeckIcons";

import s from "./study.module.css";

/**
 * WORDBOOK and the Anki export, in the study screen's top bar (#1090): the
 * export of every Wordbook item for an account, disabled while its
 * Wordbook is empty (`items`; null when the shelf didn't load), and for a
 * guest its empty place, so the bar matches the skeleton's. A failed
 * export's line hangs under them.
 */
export function StudyBarLinks({ items }: { items: number | null }) {
  const t = useTranslations();
  const { pack, account } = useMenuScreen();
  const [exportFailed, setExportFailed] = useState(false);

  return (
    <span className={s.barLinks}>
      <WordbookLink />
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

/** WORDBOOK, its chevron alone on a phone, and nothing on a narrow one. */
export function WordbookLink() {
  const t = useTranslations();

  return (
    <Link href="/wordbook" className={s.wordbookLink}>
      <span className={s.wordbookLabel}>{t("study.wordbook")}</span>
      <ChevronIcon />
    </Link>
  );
}
