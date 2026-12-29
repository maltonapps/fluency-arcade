"use client";

import { loadPack } from "@fluency-arcade/core/packs/index";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { Button } from "../../components/ui/Button.tsx";
import { Tooltip } from "../../components/ui/Tooltip.tsx";
import { AnkiDeckIcon } from "./AnkiDeckIcon.tsx";
import type { ExportEntry } from "./ankiExport.ts";

import s from "./anki.module.css";

/**
 * The Anki export in a top bar, before the corner: a small icon button with
 * a tooltip, which builds the `.apkg` of every Wordbook item, in group order,
 * in the browser. An account with no items yet (`empty`) finds it disabled,
 * and its tooltip says why. The whole pack and the deck writer
 * load only on tap; while they load and the deck is built the button is
 * named "Exporting to Anki…", dims and ignores taps. It is aria-disabled rather than disabled so
 * keyboard focus stays on it and the tooltip still opens. A failed export's
 * line hangs under it.
 */
export function AnkiExportButton({
  packId,
  empty,
  entries,
  wasmUrl,
}: {
  packId: string;
  empty: boolean;
  /** Every Wordbook item, in group order, asked for on tap. */
  entries: () => Promise<readonly ExportEntry[]> | readonly ExportEntry[];
  /** Where the website serves sql.js's wasm. */
  wasmUrl: string;
}) {
  const t = useTranslations();
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const busy = state === "busy";

  const exportDeck = async () => {
    if (busy || empty) {
      return;
    }

    setState("busy");

    try {
      const [items, pack, { exportAnkiDeck }] = await Promise.all([
        entries(),
        loadPack(packId),
        import("./ankiDownload.ts"),
      ]);

      await exportAnkiDeck(pack, items, new Date(), t, wasmUrl);
      setState("idle");
    } catch (error) {
      // warn, not error: the player already sees the error line, and Next's dev overlay counts console.error as an Issue.
      console.warn(error);
      setState("failed");
    }
  };

  const label = busy
    ? t("study.ankiExporting")
    : empty
      ? t("study.ankiExportNone")
      : t("study.ankiExport");

  return (
    <span className={s.export}>
      <Tooltip text={label}>
        <Button
          className={s.button}
          onClick={() => void exportDeck()}
          aria-disabled={busy || empty}
          aria-label={label}
          aria-busy={busy}
        >
          <AnkiDeckIcon />
        </Button>
      </Tooltip>
      {state === "failed" && (
        <span className={s.failed} role="alert">
          {t("study.ankiExportError")}
        </span>
      )}
    </span>
  );
}
