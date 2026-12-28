import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { siteCopy } from "@/config/site";
import { LegalScreen } from "@/features/legal/LegalScreen";
import libraries from "@/features/legal/libraryCredits.json";

import { CreditsText } from "@fluency-arcade/web-ui/features/legal/CreditsText.tsx";
import { indexedMetadata } from "@fluency-arcade/web-ui/lib/seo.ts";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return indexedMetadata(await siteCopy(), "/credits", t("legal.creditsTitle"));
}

/** The Credits, with the libraries this web app runs. */
export default async function CreditsPage() {
  const t = await getTranslations();

  return (
    <LegalScreen screen="credits">
      <CreditsText t={t} libraries={libraries} />
    </LegalScreen>
  );
}
