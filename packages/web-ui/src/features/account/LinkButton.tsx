"use client";

import { useTranslations } from "use-intl";

import { Button } from "../../components/ui/Button.tsx";

import a from "./account.module.css";

/** A provider's LINK on the account page, which sends the browser to it; `name` is the provider's name in a sentence. */
export function LinkButton({
  name,
  busy,
  disabled,
  onClick,
}: {
  name: string;
  /** This provider is being linked. */
  busy: boolean;
  /** Another method is being linked or unlinked. */
  disabled: boolean;
  onClick: () => void;
}) {
  const t = useTranslations();

  return (
    <Button
      className={a.linkButton}
      disabled={disabled}
      aria-busy={busy || undefined}
      aria-label={t("account.linkAria", { provider: name })}
      onClick={onClick}
    >
      {t("account.link")}
    </Button>
  );
}
