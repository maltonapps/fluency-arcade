import { getTranslations } from "next-intl/server";

import { Skeleton } from "../../components/Skeleton";
import { PremiumBoards } from "./PremiumBoards";
import { OfferButton } from "./PremiumButtons";
import { PremiumOffer } from "./PremiumOffer";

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
          action={<OfferButton trialUsed={false} />}
        />
      </PremiumBoards>
    </Skeleton>
  );
}
