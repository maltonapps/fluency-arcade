import { createTranslator } from "use-intl";

import { TERMS_UPDATED } from "@fluency-arcade/web-ui/features/legal/legalDates.ts";
import { TermsText } from "@fluency-arcade/web-ui/features/legal/TermsText.tsx";

import { OPERATOR } from "../config/operator";
import { legalPage } from "../features/legal/legalPage";
import { LegalScreen } from "../features/legal/LegalScreen";
import type { Route } from "./+types/terms";

/** The Terms of Service, at the address the app stores link to. */
export const loader = () => legalPage("terms");

export const meta: Route.MetaFunction = ({ loaderData }) => loaderData.head;

export default function TermsPage({ loaderData }: Route.ComponentProps) {
  const { lang, messages } = loaderData;
  const t = createTranslator({ locale: lang, messages });

  return (
    <LegalScreen t={t} page="terms" updated={TERMS_UPDATED}>
      <TermsText t={t} Link="a" operator={OPERATOR} />
    </LegalScreen>
  );
}
