"use client";

import type { ProviderId } from "@fluency-arcade/core/features/account/providers";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRef } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { Dialog } from "@fluency-arcade/web-ui/components/ui/Dialog.tsx";

import { EmailForm } from "./EmailForm";
import { ProviderButtons } from "./ProviderButtons";
import type { ResetReturn } from "./resetReturn";
import { useEmailForm } from "./useEmailForm";

import a from "./account.module.css";

/**
 * Sign-in panel: one button per shown OAuth provider, a thin "or" line, the
 * email and password form, the consent line, and a way back to guest play.
 * CREATE ACCOUNT, FORGOT PASSWORD? and (from the reset link) CHOOSE A NEW
 * PASSWORD are states of the same panel; the last two hide the providers.
 * Focus starts on the first provider, or on the form's first field.
 */
export function SignInDialog({
  reset,
  onClose,
  onSignIn,
  onEmailSignIn,
}: {
  /** The reset link's return, when the panel opened from it. */
  reset: ResetReturn | null;
  onClose: () => void;
  onSignIn: (provider: ProviderId) => Promise<boolean>;
  /** Signed in with email: the page renders again as the account's. */
  onEmailSignIn: () => Promise<void>;
}) {
  const t = useTranslations();
  const [form, submit] = useEmailForm(reset, async () => {
    await onEmailSignIn();
    onClose();
  });
  const first = useRef<HTMLButtonElement>(null);
  const firstField = useRef<HTMLInputElement>(null);

  const { mode } = form.panel;
  const withProviders = mode === "signIn" || mode === "signUp";

  return (
    <Dialog
      title={
        mode === "signIn"
          ? t("account.panelTitle")
          : t(`account.email.titles.${mode}`)
      }
      closeLabel={t("title.close")}
      onClose={onClose}
      className={a.dialog}
      initialFocus={withProviders ? first : firstField}
    >
      {withProviders && (
        <>
          <p className={a.body}>{t("account.panelBody")}</p>
          <ProviderButtons first={first} onSignIn={onSignIn} />
          <p className={a.or}>{t("account.email.or")}</p>
        </>
      )}
      <EmailForm state={form} submit={submit} firstField={firstField} />
      {withProviders && (
        <p className={a.consent}>
          {t.rich("legal.consent", {
            terms: (chunks) => <Link href="/terms">{chunks}</Link>,
            privacy: (chunks) => <Link href="/privacy">{chunks}</Link>,
          })}
        </p>
      )}
      <Button className={a.guest} onClick={onClose}>
        {t("account.keepGuest")}
      </Button>
    </Dialog>
  );
}
