import { premiumOnSale } from "@fluency-arcade/server/features/premium/data/premium";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { OPERATOR, siteCopy } from "@/config/site";
import { LegalScreen } from "@/features/legal/LegalScreen";

import { PRIVACY_UPDATED } from "@fluency-arcade/web-ui/features/legal/legalDates.ts";
import { PrivacyText } from "@fluency-arcade/web-ui/features/legal/privacy/PrivacyText.tsx";
import { indexedMetadata } from "@fluency-arcade/web-ui/lib/seo.ts";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return indexedMetadata(await siteCopy(), "/privacy", t("legal.privacyTitle"));
}

/** The Privacy Policy. */
export default function PrivacyPage() {
  return (
    <LegalScreen screen="privacy" updated={PRIVACY_UPDATED}>
      <PrivacyText operator={OPERATOR} premiumShown={premiumOnSale()} />
    </LegalScreen>
  );
}
