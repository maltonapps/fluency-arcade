"use client";

import type { ProviderId } from "@fluency-arcade/core/features/account/providers";
import { type RefObject, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { ProviderMark } from "../../components/icons/ProviderMark.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { useArrowFocus } from "../../lib/useArrowFocus.ts";
import { signInWith } from "./accountCalls.ts";
import type { SignInSite } from "./accountSite.ts";

import a from "./account.module.css";

/**
 * The sign-in panel's providers: one button per shown OAuth provider, and a
 * line if sign-in didn't start. ↑ ↓ move along them.
 */
export function ProviderButtons({
  site,
  first,
  refused,
}: {
  site: SignInSite;
  /** The first provider's button, which the panel focuses first. */
  first: RefObject<HTMLButtonElement | null>;
  /** The visitor is back from a sign-in that was refused. */
  refused: boolean;
}) {
  const t = useTranslations();

  const [busy, setBusy] = useState<ProviderId | null>(null);
  const [failed, setFailed] = useState(refused);
  const providers = useRef<HTMLDivElement>(null);

  useArrowFocus(providers);

  const choose = async (provider: ProviderId) => {
    setBusy(provider);
    setFailed(false);
    // On success the browser leaves for the provider, so only failure returns here.
    let ok: boolean;

    try {
      ok = await signInWith(provider, site.returns());
    } catch {
      ok = false;
    }

    if (!ok) {
      setBusy(null);
      setFailed(true);
    }
  };

  return (
    <>
      <div ref={providers} className={a.providers}>
        {site.providers.map((p, i) => (
          <Button
            key={p}
            ref={i === 0 ? first : undefined}
            className={a.provider}
            disabled={busy != null}
            aria-busy={busy === p || undefined}
            onClick={() => void choose(p)}
          >
            <ProviderMark provider={p} className={a.mark} />
            <span>
              {t("account.continueWith", {
                provider: t(`account.providers.${p}`),
              }).toUpperCase()}
            </span>
          </Button>
        ))}
      </div>
      {failed && (
        <p className={a.error} role="alert">
          {t("account.signInFailed")}
        </p>
      )}
    </>
  );
}
