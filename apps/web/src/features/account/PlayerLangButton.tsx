"use client";

import {
  type InterfaceLang,
  interfaceLangInfo,
} from "@fluency-arcade/core/i18n/interfaceLangs";
import { useTranslations } from "next-intl";
import {
  createContext,
  type ReactNode,
  type RefObject,
  use,
  useEffect,
  useRef,
  useState,
} from "react";

import { SpeakingIcon } from "../../components/icons/SpeakingIcon";
import { PlayerLangDialog } from "./PlayerLangDialog";

import n from "../../components/nav.module.css";

const FocusAfterSave = createContext<RefObject<boolean> | null>(null);

/**
 * Around the language step's `InterfaceText`, so it outlives the step: a
 * SAVE to or from the shell's language draws the step again with a new
 * I SPEAK (the shell's language has no wrapper), which takes the focus the dialog would
 * have handed back to the old one. Each visit to the step starts afresh.
 */
export function PlayerLangFocus({ children }: { children: ReactNode }) {
  const focusAfterSaveRef = useRef(false);

  return <FocusAfterSave value={focusAfterSaveRef}>{children}</FocusAfterSave>;
}

/**
 * I SPEAK on the language step (#1219): the player language in its own
 * words, opening its dialog. Signed in only: a guest goes by the browser's
 * language. The dialog hands focus back to it on closing.
 */
export function PlayerLangButton({
  account,
  lang,
}: {
  /** The id of the account it is for. */
  account: string;
  lang: InterfaceLang;
}) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const focusAfterSaveRef = use(FocusAfterSave);
  const { ownName, dir } = interfaceLangInfo(lang);

  // Runs on a new button and on a new language in the same one, so a save
  // between two other languages clears the flag too.
  useEffect(() => {
    if (focusAfterSaveRef?.current) {
      focusAfterSaveRef.current = false;
      button.current?.focus();
    }
  }, [focusAfterSaveRef, lang]);

  return (
    <>
      <button
        ref={button}
        type="button"
        className={`${n.back} ${n.playerLang}`}
        aria-label={t("account.playerLang.buttonAria", { language: ownName })}
        onClick={() => setOpen(true)}
      >
        <SpeakingIcon className={n.playerLangIcon} />
        <span lang={lang} dir={dir} className={n.playerLangName}>
          {ownName}
        </span>
      </button>
      {open && (
        <PlayerLangDialog
          account={account}
          lang={lang}
          onSaved={(saved) => {
            if (focusAfterSaveRef) {
              focusAfterSaveRef.current = saved !== lang;
            }

            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
