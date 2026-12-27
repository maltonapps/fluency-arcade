import { PREMIUM_STORES } from "@fluency-arcade/core/features/premium/premium";
import { getTranslations } from "next-intl/server";

import { Skeleton } from "../../components/Skeleton";
import { PremiumBoards } from "./PremiumBoards";
import { OfferButton } from "./PremiumButtons";
import { PremiumOffer } from "./PremiumOffer";
import { YourPlan } from "./YourPlan";

import p from "./premium.module.css";

/** Any day: it only holds the room a date takes. */
const SOME_DAY = "2027-12-28T12:00:00.000Z";

/**
 * The premium screen while the account is read: what premium has, and the
 * second board with every account's contents unseen in it (the offer, with the
 * trial and after it, and YOUR PLAN from each store), which hold the tallest
 * one's room without showing plans to an account that already has one.
 */
export async function PremiumSkeleton() {
  const t = await getTranslations();

  return (
    <Skeleton status={t("nav.loading")}>
      <PremiumBoards waiting>
        <div className={p.cases}>
          {[false, true].map((trialUsed) => (
            <div key={String(trialUsed)} className={p.case}>
              <PremiumOffer
                trialUsed={trialUsed}
                action={<OfferButton trialUsed={trialUsed} />}
              />
            </div>
          ))}
          {PREMIUM_STORES.map((store) => (
            <div key={store} className={p.case}>
              <YourPlan
                plan={{
                  period: "yearly",
                  until: SOME_DAY,
                  store,
                  renews: true,
                }}
              />
            </div>
          ))}
        </div>
      </PremiumBoards>
    </Skeleton>
  );
}
