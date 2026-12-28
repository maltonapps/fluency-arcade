"use client";

import type { ProviderId } from "@fluency-arcade/core/features/account/providers";
import { useTranslations } from "next-intl";
import { type RefObject, useRef, useState } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { useArrowFocus } from "@fluency-arcade/web-ui/lib/useArrowFocus.ts";

import { ProviderMark } from "../../components/icons/ProviderMark";
import { useScreenAccount } from "../../components/ScreenAccount";

import a from "./account.module.css";

/**
 * The sign-in panel's providers: one button per shown OAuth provider, and a
 * line if sign-in didn't start. ↑ ↓ move along them.
 */
export function ProviderButtons({
  first,
  onSignIn,
}: {
  /** The first provider's button, which the panel focuses first. */
  first: RefObject<HTMLButtonElement | null>;
  onSignIn: (provider: ProviderId) => Promise<boolean>;
}) {
  const t = useTranslations();
  const { shownProviders: shown } = useScreenAccount();

  const [busy, setBusy] = useState<ProviderId | null>(null);
  const [failed, setFailed] = useState(false);
  const providers = useRef<HTMLDivElement>(null);

  useArrowFocus(providers);

  const choose = async (provider: ProviderId) => {
    setBusy(provider);
    setFailed(false);
    // On success the browser leaves for the provider, so only failure returns here.
    let ok: boolean;

    try {
      ok = await onSignIn(provider);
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
        {shown.map((p, i) => (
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
