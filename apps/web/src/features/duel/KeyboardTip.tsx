"use client";

import type { AnswerLang } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";
import { useRef } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { Dialog } from "@fluency-arcade/web-ui/components/ui/Dialog.tsx";

import k from "./keyboard.module.css";

/**
 * The one-time keyboard tip before the first game typed in a language with a
 * keyboard of its own: how to add it on iPhone and Android. GOT IT, Escape
 * and × all close it, and the game's countdown starts after. Nothing shows
 * while `language` is null.
 */
export function KeyboardTip({
  language,
  onDone,
}: {
  /** The answer language; null while the tip is closed. */
  language: Pick<AnswerLang, "name" | "keyboards"> | null;
  onDone: () => void;
}) {
  const t = useTranslations();

  const done = useRef<HTMLButtonElement>(null);

  if (language == null) {
    return null;
  }

  const { name, keyboards } = language;

  return (
    <Dialog
      title={t("keyboardTip.title", { language: name }).toUpperCase()}
      closeLabel={t("keyboardTip.close")}
      onClose={onDone}
      className={k.tip}
      initialFocus={done}
    >
      <p className={k.tipText}>{t("keyboardTip.lead", { language: name })}</p>
      <section className={k.tipSection}>
        <h3 className={k.tipHeading}>{t("keyboardTip.iphone")}</h3>
        <p className={k.tipText}>
          {t("keyboardTip.iphoneSteps", {
            keyboard: keyboards?.iphone ?? name,
          })}
        </p>
      </section>
      <section className={k.tipSection}>
        <h3 className={k.tipHeading}>{t("keyboardTip.android")}</h3>
        <p className={k.tipText}>
          {t("keyboardTip.androidSteps", {
            keyboard: keyboards?.android ?? name,
          })}
        </p>
      </section>
      <p className={k.tipText}>{t("keyboardTip.switchKeys")}</p>
      <Button
        ref={done}
        variant="primary"
        className={k.tipDone}
        onClick={onDone}
      >
        {t("keyboardTip.done")}
      </Button>
    </Dialog>
  );
}
