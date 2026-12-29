"use client";

import {
  canUnlink,
  type SignInMethod,
} from "@fluency-arcade/core/features/account/providers";
import { useTranslations } from "use-intl";

import { EmailMark } from "./EmailMark.tsx";
import { LinkedTick } from "./LinkedTick.tsx";
import { UnlinkButton } from "./UnlinkButton.tsx";

import a from "./account.module.css";
import p from "./accountPage.module.css";

/**
 * The account page's EMAIL sign-in method, shown only once the account has
 * a password (FORGOT PASSWORD? adds one): the address, LINKED, and UNLINK
 * unless it is the last method.
 */
export function EmailMethodRow({
  email,
  linked,
  busy,
  onUnlink,
}: {
  email: string;
  linked: SignInMethod[];
  /** The method being linked or unlinked, if any. */
  busy: SignInMethod | null;
  onUnlink: () => void;
}) {
  const t = useTranslations();

  return (
    <li className={p.method}>
      <EmailMark className={`${p.mark} ${p.emailMark}`} />
      <span className={p.methodName}>
        {t("account.emailMethod")}
        <span className={p.address}>{email}</span>
      </span>
      <span className={a.linked}>
        <LinkedTick />
        {t("account.linked")}
      </span>
      {canUnlink(linked, "credential") && (
        <UnlinkButton
          name={t("account.email.methodName")}
          busy={busy === "credential"}
          disabled={busy != null}
          onClick={onUnlink}
        />
      )}
    </li>
  );
}
