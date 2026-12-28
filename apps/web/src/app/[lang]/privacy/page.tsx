import { indexedMetadata } from "@fluency-arcade/web-ui/lib/seo.ts";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { siteCopy } from "@/config/site";
import { LegalScreen } from "@/features/legal/LegalScreen";
import { AccountDataSection } from "@/features/legal/privacy/AccountDataSection";
import { ChangesSection } from "@/features/legal/privacy/ChangesSection";
import { ChildrenSection } from "@/features/legal/privacy/ChildrenSection";
import { CookiesSection } from "@/features/legal/privacy/CookiesSection";
import { GoogleDataSection } from "@/features/legal/privacy/GoogleDataSection";
import { GuestSection } from "@/features/legal/privacy/GuestSection";
import { LawfulBasisSection } from "@/features/legal/privacy/LawfulBasisSection";
import { MobileAppSection } from "@/features/legal/privacy/MobileAppSection";
import { OperatorSection } from "@/features/legal/privacy/OperatorSection";
import { ProcessorsSection } from "@/features/legal/privacy/ProcessorsSection";
import { RetentionSection } from "@/features/legal/privacy/RetentionSection";
import { RightsSection } from "@/features/legal/privacy/RightsSection";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return indexedMetadata(await siteCopy(), "/privacy", t("legal.privacyTitle"));
}

/**
 * The Privacy Policy, one component per section. Every claim in them is
 * checked against what the game keeps (`src/server/schema.ts`, the browser's
 * storage, the mobile app's device storage and the services both call), so
 * change them with it. Long prose, so it lives in
 * `src/features/legal/privacy/` rather than in the interface text (`src/i18n/`).
 */
export default function PrivacyPage() {
  return (
    <LegalScreen screen="privacy" updated="28 December 2026">
      <OperatorSection />
      <GuestSection />
      <MobileAppSection />
      <AccountDataSection />
      <GoogleDataSection />
      <LawfulBasisSection />
      <ProcessorsSection />
      <CookiesSection />
      <RetentionSection />
      <RightsSection />
      <ChildrenSection />
      <ChangesSection />
    </LegalScreen>
  );
}
