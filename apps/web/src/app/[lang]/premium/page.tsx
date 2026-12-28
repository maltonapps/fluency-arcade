import { premiumBack } from "@fluency-arcade/core/features/premium/premiumBack";
import {
  premiumOnSale,
  readPremium,
} from "@fluency-arcade/server/features/premium/data/premium";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { CourseScreen } from "@/components/CourseScreen";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { AreaScreen } from "@/features/hub/AreaScreen";
import { PremiumBoards } from "@/features/premium/PremiumBoards";
import { OfferAction } from "@/features/premium/PremiumButtons";
import { PremiumOffer } from "@/features/premium/PremiumOffer";
import { PremiumSkeleton } from "@/features/premium/PremiumSkeleton";
import { YourPlan } from "@/features/premium/YourPlan";
import { loadScreen } from "@/server/data/screen";

/** What it shows is the account's own, so it is not indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("premium");

  return { title: t("pageTitle"), robots: { index: false } };
}

/**
 * The premium screen (#1434, round 80): what premium has, with the plans or
 * the account's own. Not found while premium isn't on sale (ADR 0040), which
 * the static shell already knows; the account streams in (ADR 0018).
 */
export default function PremiumPage({
  searchParams,
}: PageProps<"/[lang]/premium">) {
  if (!premiumOnSale()) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <AreaFallback screen="premium">
          <PremiumSkeleton />
        </AreaFallback>
      }
    >
      <Premium searchParams={searchParams} />
    </Suspense>
  );
}

/** The offer, for a guest too, or the plan the account is on. */
async function Premium({
  searchParams,
}: Pick<PageProps<"/[lang]/premium">, "searchParams">) {
  const [screen, { from }] = await Promise.all([loadScreen(), searchParams]);

  // Premium is read by the clock and never cached, so it waits for a real visit: a prefetch stops at the skeleton.
  await connection();

  const {
    onSale,
    plan,
    trialUsed = false,
  } = await readPremium(screen.account.user?.id ?? null);

  // A build made elsewhere and served as the live site has the shell of where it was built.
  if (!onSale) {
    notFound();
  }

  return (
    <CourseScreen screen={screen}>
      <AreaScreen screen="premium" back={premiumBack(from)}>
        <PremiumBoards>
          {plan ? (
            <YourPlan plan={plan} />
          ) : (
            <PremiumOffer
              trialUsed={trialUsed}
              action={<OfferAction trialUsed={trialUsed} />}
            />
          )}
        </PremiumBoards>
      </AreaScreen>
    </CourseScreen>
  );
}
