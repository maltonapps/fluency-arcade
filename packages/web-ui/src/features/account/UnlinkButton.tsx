"use client";

import { useTranslations } from "use-intl";

import { Button } from "../../components/ui/Button.tsx";

import p from "./accountPage.module.css";

/** A sign-in method's UNLINK on the account page; `name` is the method's name in a sentence. */
export function UnlinkButton({
  name,
  busy,
  disabled,
  onClick,
}: {
  name: string;
  /** This method is being unlinked. */
  busy: boolean;
  /** Another method is being linked or unlinked. */
  disabled: boolean;
  onClick: () => void;
}) {
  const t = useTranslations();

  return (
    <Button
      className={p.unlink}
      disabled={disabled}
      aria-busy={busy || undefined}
      aria-label={t("account.unlinkAria", { provider: name })}
      onClick={onClick}
    >
      {t("account.unlink")}
    </Button>
  );
}
