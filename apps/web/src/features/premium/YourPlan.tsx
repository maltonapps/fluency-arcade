import type { PremiumPlan } from "@fluency-arcade/core/features/premium/premium";
import { CROWN_ART } from "@fluency-arcade/core/features/premium/premiumArt";
import { planPrices } from "@fluency-arcade/core/features/premium/premiumOffer";
import { getLocale, getTranslations } from "next-intl/server";

import { PixelPicture } from "@/components/icons/PixelPicture";

import { Button } from "../../components/ui/Button";
import { PlanDate } from "./PlanDate";

import p from "./premium.module.css";

/**
 * YOUR PLAN, for an account with premium: the plan, its price, the day it
 * renews (or, cancelled, ends) and where it was bought. MANAGE does nothing
 * until buying is built (#1437).
 */
export async function YourPlan({ plan }: { plan: PremiumPlan }) {
  const t = await getTranslations("premium");
  const prices = planPrices(await getLocale());
  const rows = [
    { name: t("title"), value: t(plan.period) },
    {
      name: t("price"),
      value: t(plan.period === "yearly" ? "perYear" : "perMonth", {
        price: prices[plan.period],
      }),
    },
    {
      name: t(plan.renews ? "renews" : "ends"),
      value: <PlanDate until={plan.until} />,
    },
    { name: t("paidThrough"), value: t(`stores.${plan.store}`) },
  ];

  return (
    <>
      <h2 className={p.planTitle}>
        <PixelPicture rows={CROWN_ART} className={p.crown} />
        {t("yourPlan")}
      </h2>
      <dl className={p.planRows}>
        {rows.map(({ name, value }) => (
          <div key={name} className={p.planRow}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Button variant="outlined" className={p.manage}>
        {t("manage")}
      </Button>
    </>
  );
}
