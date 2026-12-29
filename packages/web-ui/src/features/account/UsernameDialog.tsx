"use client";

import { USERNAME } from "@fluency-arcade/core/config/game";
import type { UsernameFailure } from "@fluency-arcade/core/features/account/usernameFailure";
import { useId, useRef } from "react";
import { useTranslations } from "use-intl";

import { Button } from "../../components/ui/Button.tsx";
import { Dialog } from "../../components/ui/Dialog.tsx";
import { useUsernameSave } from "./useUsernameSave.ts";

import a from "./account.module.css";

/**
 * Changes the account's username, opened from the account page's CHANGE.
 * The server checks every rule; a name it refuses stays in the field with
 * the reason under it until the next SAVE, and a saved one closes the
 * dialog, the page showing it at once.
 */
export function UsernameDialog({
  username,
  changeUsername,
  onClose,
}: {
  username: string;
  /** Null once saved, which the page shows at once; else why not. */
  changeUsername: (input: unknown) => Promise<UsernameFailure | null>;
  onClose: () => void;
}) {
  const t = useTranslations();

  const field = useRef<HTMLInputElement>(null);
  const problemId = useId();
  const [{ failure, tried }, save, saving] = useUsernameSave(
    username,
    changeUsername,
    onClose,
  );

  return (
    <Dialog
      title={t("account.username.title")}
      closeLabel={t("title.close")}
      onClose={onClose}
      className={a.usernameDialog}
      initialFocus={field}
    >
      <form className={a.usernameForm} action={save}>
        <span data-focus-field>
          <input
            ref={field}
            name="username"
            className={a.usernameInput}
            aria-label={t("account.username.label")}
            aria-invalid={failure ? true : undefined}
            aria-describedby={failure ? problemId : undefined}
            defaultValue={tried}
            maxLength={USERNAME.max}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            enterKeyHint="done"
            onFocus={(e) => e.currentTarget.select()}
          />
        </span>
        {failure && (
          <p id={problemId} className={a.error} role="alert">
            {t(`account.username.problems.${failure}`)}
          </p>
        )}
        <div className={a.dialogActions}>
          <Button
            variant="outlined"
            className={a.dialogCancel}
            disabled={saving}
            onClick={onClose}
          >
            {t("account.username.cancel")}
          </Button>
          <Button
            type="submit"
            variant="primary"
            className={a.usernameSave}
            disabled={saving}
            aria-busy={saving || undefined}
          >
            {saving ? t("account.username.saving") : t("account.username.save")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
