"use client";

import { TRIAL_DAYS } from "@fluency-arcade/core/features/premium/premiumOffer";
import { useTranslations } from "next-intl";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { useMenuScreen } from "../../components/MenuScreen";

import p from "./premium.module.css";

/** The gold button: TRY 7 DAYS FREE, or GET PREMIUM after a used trial. It starts nothing until buying is built (#1437). */
export function OfferButton({ trialUsed }: { trialUsed: boolean }) {
  const t = useTranslations("premium");

  return (
    <Button variant="primary" size="menu" className={p.action}>
      {trialUsed ? t("getPremium") : t("tryFree", { days: TRIAL_DAYS })}
    </Button>
  );
}

/** The offer's button: the gold one, or for a guest SIGN IN, which comes back to this screen. */
export function OfferAction({ trialUsed }: { trialUsed: boolean }) {
  const t = useTranslations("account");
  const { account, openSignIn } = useMenuScreen();

  if (account.user) {
    return <OfferButton trialUsed={trialUsed} />;
  }

  return (
    <Button
      variant="primary"
      size="menu"
      className={p.action}
      onClick={openSignIn}
    >
      {t("signIn")}
    </Button>
  );
}

/** YOUR PLAN's MANAGE. It opens nothing until buying is built (#1437). */
export function ManageButton() {
  const t = useTranslations("premium");

  return (
    <Button variant="outlined" className={p.manage}>
      {t("manage")}
    </Button>
  );
}
