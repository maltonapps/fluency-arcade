"use client";

import type { FreshSessionFailure } from "@fluency-arcade/core/features/account/freshSession";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { Dialog } from "@fluency-arcade/web-ui/components/ui/Dialog.tsx";
import { Stik } from "@fluency-arcade/web-ui/features/coach/Stik.tsx";

import a from "./account.module.css";

/**
 * Asks before deleting the account, opened from the account page, with
 * Stik wincing beside the warning (round 47). On
 * success the account is gone and whoever opened this moves on as a guest;
 * on failure it stays open and says why, with the account untouched.
 */
export function DeleteAccountDialog({
  onClose,
  onDelete,
}: {
  onClose: () => void;
  /** Null once the account is deleted, else why it wasn't. */
  onDelete: () => Promise<FreshSessionFailure | null>;
}) {
  const t = useTranslations();

  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<FreshSessionFailure | null>(null);

  const confirm = async () => {
    setBusy(true);
    setFailure(null);
    let result: FreshSessionFailure | null;

    try {
      result = await onDelete();
    } catch {
      result = "failed";
    }

    // On success the account page, and this dialog with it, unmounts.
    if (result) {
      setBusy(false);
      setFailure(result);
    }
  };

  return (
    <Dialog
      title={t("account.delete.title")}
      closeLabel={t("title.close")}
      onClose={onClose}
      className={a.deleteDialog}
    >
      <div className={a.deleteBody}>
        <Stik pose="miss" className={a.deleteStik} />
        <p className={a.body}>{t("account.delete.body")}</p>
      </div>
      {failure && (
        <p className={a.linkError} role="alert">
          {failure === "signInAgain"
            ? t("account.delete.signInAgain")
            : t("account.delete.failed")}
        </p>
      )}
      <div className={a.dialogActions}>
        <Button
          variant="outlined"
          className={a.dialogCancel}
          disabled={busy}
          onClick={onClose}
        >
          {t("account.delete.cancel")}
        </Button>
        <Button
          variant="outlined"
          className={a.deleteConfirm}
          disabled={busy}
          aria-busy={busy || undefined}
          onClick={() => void confirm()}
        >
          {busy ? t("account.delete.deleting") : t("account.delete.confirm")}
        </Button>
      </div>
    </Dialog>
  );
}
