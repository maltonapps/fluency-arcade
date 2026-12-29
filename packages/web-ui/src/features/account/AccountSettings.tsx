"use client";

import type { FreshSessionFailure } from "@fluency-arcade/core/features/account/freshSession";
import type {
  ProviderId,
  SignInMethod,
} from "@fluency-arcade/core/features/account/providers";
import type { UsernameFailure } from "@fluency-arcade/core/features/account/usernameFailure";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { Button } from "../../components/ui/Button.tsx";
import { type AccountDialog, AccountDialogs } from "./AccountDialogs.tsx";
import type { AccountDetails } from "./accountSite.ts";
import { SignInMethods } from "./SignInMethods.tsx";
import { useLink } from "./useLink.ts";

import p from "./accountPage.module.css";

/**
 * The account page's contents (round 47, option A): one board with the
 * USERNAME and its CHANGE, then the SIGN-IN METHODS, and DELETE ACCOUNT
 * under it.
 */
export function AccountSettings({
  account,
  providers,
  page,
  changeUsername,
  unlink,
  onDeleted,
}: {
  account: AccountDetails;
  /** The providers a player can link. */
  providers: readonly ProviderId[];
  /** This page's address, which a provider's page comes back to. */
  page: string;
  /** Null once saved, which the page shows at once; else why not. */
  changeUsername: (input: unknown) => Promise<UsernameFailure | null>;
  /** Null once unlinked, which the page shows at once; else why not. */
  unlink: (method: SignInMethod) => Promise<FreshSessionFailure | null>;
  /** The account is gone and the player signed out: leaves for a page a guest sees. */
  onDeleted: () => Promise<void>;
}) {
  const t = useTranslations();
  const { username, email, methods } = account;

  const [dialog, setDialog] = useState<AccountDialog | null>(null);
  const { result, link } = useLink(account.id, page);

  return (
    <main className={p.page}>
      <section className={p.board} aria-label={t("account.page.settingsAria")}>
        <section className={p.section}>
          <h2 className={p.label}>{t("account.username.title")}</h2>
          <div className={p.usernameLine}>
            <span className={p.username}>{username.toUpperCase()}</span>
            <Button
              className={p.change}
              aria-label={t("account.username.changeAria")}
              onClick={() => setDialog("username")}
            >
              {t("account.username.change")}
            </Button>
          </div>
        </section>
        <SignInMethods
          linked={methods}
          email={email}
          providers={providers}
          linkResult={result}
          onLink={link}
          onUnlink={unlink}
        />
      </section>
      <div className={p.deleteRow}>
        <Button className={p.delete} onClick={() => setDialog("delete")}>
          {t("account.delete.button")}
        </Button>
      </div>
      <AccountDialogs
        dialog={dialog}
        account={account}
        changeUsername={changeUsername}
        onClose={() => setDialog(null)}
        onDeleted={onDeleted}
      />
    </main>
  );
}
