import { readShownProviders } from "@fluency-arcade/server/socialProviders";
import { getTranslations } from "next-intl/server";

import { ProviderMark } from "@fluency-arcade/web-ui/components/icons/ProviderMark.tsx";

import { Bar, Skeleton } from "../../components/Skeleton";

import p from "@fluency-arcade/web-ui/features/account/accountPage.module.css";

import "server-only";

/**
 * The account page's skeleton (`AccountSettings` in its own classes): the
 * board's headings, CHANGE, the providers and DELETE ACCOUNT as they will
 * stand, with flat blocks where the username and each method's state go.
 */
export async function AccountSkeleton() {
  const t = await getTranslations();

  return (
    <Skeleton status={t("nav.loading")}>
      <div className={p.page}>
        <div className={p.board}>
          <div className={p.section}>
            <span className={p.label}>{t("account.username.title")}</span>
            <div className={p.usernameLine}>
              <span className={p.username}>
                <Bar width={8} />
              </span>
              <span className={p.change}>{t("account.username.change")}</span>
            </div>
          </div>
          <div className={p.section}>
            <span className={p.label}>{t("account.signInMethods")}</span>
            <ul className={p.methods}>
              {readShownProviders().map((provider) => (
                <li key={provider} className={p.method}>
                  <ProviderMark provider={provider} className={p.mark} />
                  <span className={p.methodName}>
                    {t(`account.providers.${provider}`).toUpperCase()}
                  </span>
                  <Bar width={8} />
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className={p.deleteRow}>
          <span className={p.delete}>{t("account.delete.button")}</span>
        </div>
      </div>
    </Skeleton>
  );
}
