import type { Operator } from "../operator.ts";
import { AccountDataSection } from "./AccountDataSection.tsx";
import { ChangesSection } from "./ChangesSection.tsx";
import { ChildrenSection } from "./ChildrenSection.tsx";
import { CookiesSection } from "./CookiesSection.tsx";
import { GoogleDataSection } from "./GoogleDataSection.tsx";
import { GuestSection } from "./GuestSection.tsx";
import { LawfulBasisSection } from "./LawfulBasisSection.tsx";
import { MobileAppSection } from "./MobileAppSection.tsx";
import { OperatorSection } from "./OperatorSection.tsx";
import { ProcessorsSection } from "./ProcessorsSection.tsx";
import { RetentionSection } from "./RetentionSection.tsx";
import { RightsSection } from "./RightsSection.tsx";

/**
 * The Privacy Policy, one component per section. Every claim in them is
 * checked against what the game keeps (the web app's `src/server/schema.ts`,
 * the browser's storage, the mobile app's device storage and the services
 * both call), so change them with it, and its date (`PRIVACY_UPDATED`). Long
 * prose, so it lives here rather than in the interface text (`i18n/`).
 */
export function PrivacyText({
  operator,
  premiumShown,
}: {
  operator: Operator;
  /** Whether the site shows premium: its data is named only where it does. */
  premiumShown: boolean;
}) {
  return (
    <>
      <OperatorSection operator={operator} />
      <GuestSection />
      <MobileAppSection />
      <AccountDataSection premiumShown={premiumShown} />
      <GoogleDataSection />
      <LawfulBasisSection />
      <ProcessorsSection />
      <CookiesSection />
      <RetentionSection operator={operator} />
      <RightsSection operator={operator} />
      <ChildrenSection operator={operator} />
      <ChangesSection />
    </>
  );
}
