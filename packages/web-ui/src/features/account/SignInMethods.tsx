"use client";

import type { FreshSessionFailure } from "@fluency-arcade/core/features/account/freshSession";
import {
  canUnlink,
  type ProviderId,
  type SignInMethod,
} from "@fluency-arcade/core/features/account/providers";
import { useId } from "react";
import { useTranslations } from "use-intl";

import { ProviderMark } from "../../components/icons/ProviderMark.tsx";
import type { Translator } from "../../i18n/translator.ts";
import { EmailMethodRow } from "./EmailMethodRow.tsx";
import { LinkButton } from "./LinkButton.tsx";
import { LinkedTick } from "./LinkedTick.tsx";
import { UnlinkButton } from "./UnlinkButton.tsx";
import type { LinkResult } from "./useLink.ts";
import { type UnlinkFailed, useMethodActions } from "./useMethodActions.ts";

import a from "./account.module.css";
import p from "./accountPage.module.css";

/** A sign-in method's name inside a sentence. */
const methodName = (t: Translator, method: SignInMethod) =>
  method === "credential"
    ? t("account.email.methodName")
    : t(`account.providers.${method}`);

/** The line under the methods when the last unlink, or the link just returned from, didn't work. */
function failureLine(
  t: Translator,
  unlinkFailed: UnlinkFailed | null,
  linkResult: LinkResult | null,
): string | null {
  if (unlinkFailed) {
    return t(
      unlinkFailed.failure === "signInAgain"
        ? "account.unlinkSignInAgain"
        : "account.unlinkFailed",
      { provider: methodName(t, unlinkFailed.method) },
    );
  }

  if (!linkResult?.error) {
    return null;
  }

  return t(
    linkResult.error === "taken" ? "account.linkTaken" : "account.linkFailed",
    { provider: t(`account.providers.${linkResult.provider}`) },
  );
}

/**
 * The account page's SIGN-IN METHODS: each provider, LINKED with UNLINK
 * (left out on the last one, so the account keeps a way in), or with LINK,
 * which sends the browser to the provider, then EMAIL once the account has
 * a password. A link or unlink that didn't work says so on one line.
 */
export function SignInMethods({
  linked,
  email,
  providers,
  linkResult,
  onLink,
  onUnlink,
}: {
  /** The account's linked sign-in methods, from the session. */
  linked: SignInMethod[];
  /** The account's email, shown on EMAIL. */
  email: string;
  /** The providers a player can link. */
  providers: readonly ProviderId[];
  linkResult: LinkResult | null;
  onLink: (provider: ProviderId) => Promise<boolean>;
  /** Null once unlinked, which the page shows at once; else why not. */
  onUnlink: (method: SignInMethod) => Promise<FreshSessionFailure | null>;
}) {
  const t = useTranslations();

  const { busy, unlinkFailed, link, unlink } = useMethodActions(
    onLink,
    onUnlink,
  );
  const headingId = useId();

  const failure = failureLine(t, unlinkFailed, linkResult);

  return (
    <section className={p.section} aria-labelledby={headingId}>
      <h2 id={headingId} className={p.label}>
        {t("account.signInMethods")}
      </h2>
      <ul className={p.methods}>
        {providers.map((provider) => {
          const providerName = t(`account.providers.${provider}`);
          const isLinked = linked.includes(provider);

          return (
            <li key={provider} className={p.method}>
              <ProviderMark provider={provider} className={p.mark} />
              <span className={p.methodName}>{providerName.toUpperCase()}</span>
              {isLinked && (
                <span className={a.linked}>
                  <LinkedTick />
                  {t("account.linked")}
                </span>
              )}
              {canUnlink(linked, provider) && (
                <UnlinkButton
                  name={providerName}
                  busy={busy === provider}
                  disabled={busy != null}
                  onClick={() => void unlink(provider)}
                />
              )}
              {!isLinked && (
                <LinkButton
                  name={providerName}
                  busy={busy === provider}
                  disabled={busy != null}
                  onClick={() => void link(provider)}
                />
              )}
            </li>
          );
        })}
        {linked.includes("credential") && (
          <EmailMethodRow
            email={email}
            linked={linked}
            busy={busy}
            onUnlink={() => void unlink("credential")}
          />
        )}
      </ul>
      {failure && (
        <p className={a.linkError} role="alert">
          {failure}
        </p>
      )}
    </section>
  );
}
