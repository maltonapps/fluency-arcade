import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { OPERATOR, siteCopy } from "@/config/site";
import { LegalScreen } from "@/features/legal/LegalScreen";

import { TERMS_UPDATED } from "@fluency-arcade/web-ui/features/legal/legalDates.ts";
import { TermsText } from "@fluency-arcade/web-ui/features/legal/TermsText.tsx";
import { indexedMetadata } from "@fluency-arcade/web-ui/lib/seo.ts";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return indexedMetadata(await siteCopy(), "/terms", t("legal.termsTitle"));
}

/** The Terms of Service. */
export default async function TermsPage() {
  const t = await getTranslations();

  return (
    <LegalScreen screen="terms" updated={TERMS_UPDATED}>
      <TermsText t={t} Link={Link} operator={OPERATOR} />
    </LegalScreen>
  );
}
