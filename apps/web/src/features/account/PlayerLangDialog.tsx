"use client";

import {
  INTERFACE_LANG_CODES,
  type InterfaceLang,
  interfaceLangInfo,
  isInterfaceLang,
} from "@fluency-arcade/core/i18n/interfaceLangs";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";

import { changePlayerLang } from "@/features/account/server/playerLang";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { Dialog } from "@fluency-arcade/web-ui/components/ui/Dialog.tsx";
import { Select } from "@fluency-arcade/web-ui/components/ui/Select.tsx";

import a from "@fluency-arcade/web-ui/features/account/account.module.css";

/** Every player language, in its own words. */
const LANGUAGES = INTERFACE_LANG_CODES.map((code) => (
  <option key={code} value={code} lang={code} dir={interfaceLangInfo(code).dir}>
    {interfaceLangInfo(code).ownName}
  </option>
));

/**
 * I SPEAK's dialog (#1059), built like the username dialog: a native menu
 * of the player languages, each in its own words (one row of them ran off a
 * phone, #1236), and SAVE. A saved language closes it,
 * the language step behind it showing that language's courses at once;
 * `onSaved` hears which.
 */
export function PlayerLangDialog({
  account,
  lang,
  onSaved,
  onClose,
}: {
  /** The id of the account it is for. */
  account: string;
  lang: InterfaceLang;
  onSaved: (saved: InterfaceLang) => void;
  onClose: () => void;
}) {
  const t = useTranslations();

  const [picked, setPicked] = useState(lang);
  const [failed, save, saving] = useActionState(async () => {
    let saved: boolean;

    try {
      saved = await changePlayerLang(account, picked);
    } catch {
      saved = false;
    }

    if (saved) {
      onSaved(picked);
    }

    return !saved;
  }, false);

  return (
    <Dialog
      title={t("account.playerLang.title")}
      closeLabel={t("title.close")}
      onClose={onClose}
      className={a.usernameDialog}
    >
      <form className={a.usernameForm} action={save}>
        <Select
          aria-label={t("account.playerLang.label")}
          value={picked}
          onChange={(e) => {
            if (isInterfaceLang(e.target.value)) {
              setPicked(e.target.value);
            }
          }}
        >
          {LANGUAGES}
        </Select>
        {failed && (
          <p className={a.error} role="alert">
            {t("account.playerLang.failed")}
          </p>
        )}
        <div className={a.dialogActions}>
          <Button
            variant="outlined"
            className={a.dialogCancel}
            disabled={saving}
            onClick={onClose}
          >
            {t("account.playerLang.cancel")}
          </Button>
          <Button
            type="submit"
            variant="primary"
            className={a.usernameSave}
            disabled={saving}
            aria-busy={saving || undefined}
          >
            {saving
              ? t("account.playerLang.saving")
              : t("account.playerLang.save")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
