import { TRIAL_DAYS } from "@fluency-arcade/core/features/premium/premiumOffer";
import { getTranslations } from "next-intl/server";

import { Skeleton } from "../../components/Skeleton";
import { buttonClass } from "../../components/ui/Button";
import { PremiumBoards } from "./PremiumBoards";
import { PremiumOffer } from "./PremiumOffer";

import p from "./premium.module.css";

/**
 * The premium screen while the account is read: what premium has, and the
 * second board with the offer unseen in it, which holds its room without
 * showing plans to an account that already has one.
 */
export async function PremiumSkeleton() {
  const t = await getTranslations();

  return (
    <Skeleton status={t("nav.loading")}>
      <PremiumBoards waiting>
        <PremiumOffer
          trialUsed={false}
          action={
            <span className={buttonClass(p.action, "primary", "menu")}>
              {t("premium.tryFree", { days: TRIAL_DAYS })}
            </span>
          }
        />
      </PremiumBoards>
    </Skeleton>
  );
}
