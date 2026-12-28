import { loadPack } from "@fluency-arcade/core/packs/index";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { loadWordbookAll } from "@/server/reads";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { Tooltip } from "../../components/ui/Tooltip";
import { AnkiDeckIcon } from "./DeckIcons";

import s from "./study.module.css";

/**
 * The Anki export at the end of the shelf's top row, a small icon button
 * with a tooltip: builds the `.apkg` of every Wordbook item, in group order,
 * in the browser. An account with no items yet (`empty`) finds it disabled,
 * and its tooltip says why. The items, the whole pack and the deck writer
 * load only on tap; while they load and the deck is built the button is
 * named "Exporting to Anki…", dims and ignores taps. It is aria-disabled rather than disabled so
 * keyboard focus stays on it and the tooltip still opens.
 */
export function AnkiExportButton({
  pack,
  empty,
  onFail,
}: {
  pack: PackShell;
  empty: boolean;
  onFail: (failed: boolean) => void;
}) {
  const t = useTranslations();

  const [busy, setBusy] = useState(false);

  const exportDeck = async () => {
    if (busy || empty) {
      return;
    }

    setBusy(true);
    onFail(false);

    try {
      const [entries, full, { exportAnkiDeck }] = await Promise.all([
        loadWordbookAll(pack.meta.id),
        loadPack(pack.meta.id),
        import("@/features/anki/ankiDownload"),
      ]);

      if (!entries) {
        throw new Error("The Wordbook list didn't load for the Anki export.");
      }

      await exportAnkiDeck(full, entries, new Date(), t);
    } catch (error) {
      // warn, not error: the player already sees the error line, and Next's dev overlay counts console.error as an Issue.
      console.warn(error);
      onFail(true);
    } finally {
      setBusy(false);
    }
  };

  const label = busy
    ? t("study.ankiExporting")
    : empty
      ? t("study.ankiExportNone")
      : t("study.ankiExport");

  return (
    <Tooltip text={label}>
      <Button
        className={s.ankiExport}
        onClick={() => void exportDeck()}
        aria-disabled={busy || empty}
        aria-label={label}
        aria-busy={busy}
      >
        <AnkiDeckIcon />
      </Button>
    </Tooltip>
  );
}
