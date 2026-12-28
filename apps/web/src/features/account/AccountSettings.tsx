"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { useMenuScreen } from "../../components/MenuScreen";
import { type AccountDialog, AccountDialogs } from "./AccountDialogs";
import { SignInMethods } from "./SignInMethods";

import p from "./accountPage.module.css";

/**
 * The account page's contents (round 47, option A): one board with the
 * USERNAME and its CHANGE, then the SIGN-IN METHODS, and DELETE ACCOUNT
 * under it. The page sends guests to the hub, so this always has an account
 * but for the moment between deleting it and landing there.
 */
export function AccountSettings() {
  const t = useTranslations();

  const { account } = useMenuScreen();
  const [dialog, setDialog] = useState<AccountDialog | null>(null);
  const { user } = account;

  if (!user) {
    return null;
  }

  return (
    <main className={p.page}>
      <section className={p.board} aria-label={t("account.page.settingsAria")}>
        <section className={p.section}>
          <h2 className={p.label}>{t("account.username.title")}</h2>
          <div className={p.usernameLine}>
            <span className={p.username}>{user.username.toUpperCase()}</span>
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
          linked={user.methods}
          email={user.email}
          linkResult={account.linkResult}
          onLink={account.linkProvider}
        />
      </section>
      <div className={p.deleteRow}>
        <Button className={p.delete} onClick={() => setDialog("delete")}>
          {t("account.delete.button")}
        </Button>
      </div>
      <AccountDialogs
        dialog={dialog}
        username={user.username}
        onClose={() => setDialog(null)}
        deleteAccount={account.deleteAccount}
      />
    </main>
  );
}
