"use client";

import { useRef } from "react";
import { useTranslations } from "use-intl";

import { Button } from "../../components/ui/Button.tsx";
import { Dialog } from "../../components/ui/Dialog.tsx";
import type { SignInSite } from "./accountSite.ts";
import { EmailForm } from "./EmailForm.tsx";
import { ProviderButtons } from "./ProviderButtons.tsx";
import type { ResetReturn } from "./resetReturn.ts";
import { useEmailForm } from "./useEmailForm.ts";

import a from "./account.module.css";

/**
 * Sign-in panel: one button per shown OAuth provider, a thin "or" line, the
 * email and password form, the consent line, and a way back to guest play.
 * CREATE ACCOUNT, FORGOT PASSWORD? and (from the reset link) CHOOSE A NEW
 * PASSWORD are states of the same panel; the last two hide the providers.
 * Focus starts on the first provider, or on the form's first field.
 */
export function SignInDialog({
  site,
  reset,
  refused = false,
  onClose,
  onEmailSignIn,
}: {
  site: SignInSite;
  /** The reset link's return, when the panel opened from it. */
  reset: ResetReturn | null;
  /** The panel opened as a provider, or a confirm link, refused. */
  refused?: boolean;
  onClose: () => void;
  /** Signed in with email: shows the page as the account's, or waits while the browser loads another. */
  onEmailSignIn: () => Promise<void>;
}) {
  const t = useTranslations();
  const { Link } = site;
  const [form, submit] = useEmailForm(reset, site.returns, async () => {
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
          <ProviderButtons site={site} first={first} refused={refused} />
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
