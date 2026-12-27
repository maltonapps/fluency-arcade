"use client";

import { TRIAL_DAYS } from "@fluency-arcade/core/features/premium/premiumOffer";
import { useTranslations } from "next-intl";

import { useMenuScreen } from "../../components/MenuScreen";
import { Button } from "../../components/ui/Button";

import p from "./premium.module.css";

/**
 * The offer's gold button: TRY 7 DAYS FREE, or GET PREMIUM after a used
 * trial, which start nothing until buying is built (#1437); for a guest SIGN
 * IN, which comes back to this screen.
 */
export function OfferAction({ trialUsed }: { trialUsed: boolean }) {
  const t = useTranslations();
  const { account, openSignIn } = useMenuScreen();

  if (!account.user) {
    return (
      <Button
        variant="primary"
        size="menu"
        className={p.action}
        onClick={openSignIn}
      >
        {t("account.signIn")}
      </Button>
    );
  }

  return (
    <Button variant="primary" size="menu" className={p.action}>
      {trialUsed
        ? t("premium.getPremium")
        : t("premium.tryFree", { days: TRIAL_DAYS })}
    </Button>
  );
}
