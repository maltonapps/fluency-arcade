import { PREMIUM_ON_SALE } from "@fluency-arcade/core/config/premium";
import { createTranslator } from "use-intl";

import { PRIVACY_UPDATED } from "@fluency-arcade/web-ui/features/legal/legalDates.ts";
import { PrivacyText } from "@fluency-arcade/web-ui/features/legal/privacy/PrivacyText.tsx";

import { OPERATOR } from "../config/operator";
import { legalPage } from "../features/legal/legalPage";
import { LegalScreen } from "../features/legal/LegalScreen";
import type { Route } from "./+types/privacy";

/** The Privacy Policy, at the address the app stores link to. */
export const loader = () => legalPage("privacy");

export const meta: Route.MetaFunction = ({ loaderData }) => loaderData.head;

export default function PrivacyPage({ loaderData }: Route.ComponentProps) {
  const { lang, messages } = loaderData;
  const t = createTranslator({ locale: lang, messages });

  return (
    <LegalScreen t={t} page="privacy" updated={PRIVACY_UPDATED}>
      <PrivacyText operator={OPERATOR} premiumShown={PREMIUM_ON_SALE} />
    </LegalScreen>
  );
}
