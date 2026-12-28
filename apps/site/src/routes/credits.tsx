import { createTranslator } from "use-intl";

import { CreditsText } from "@fluency-arcade/web-ui/features/legal/CreditsText.tsx";

import { legalPage } from "../features/legal/legalPage";
import { LegalScreen } from "../features/legal/LegalScreen";
import libraries from "../features/legal/libraryCredits.json";
import type { Route } from "./+types/credits";

/** The Credits, with the libraries this website, the game app and the packages they share run. */
export const loader = () => legalPage("credits");

export const meta: Route.MetaFunction = ({ loaderData }) => loaderData.head;

export default function CreditsPage({ loaderData }: Route.ComponentProps) {
  const { lang, messages } = loaderData;
  const t = createTranslator({ locale: lang, messages });

  return (
    <LegalScreen t={t} page="credits">
      <CreditsText t={t} libraries={libraries} />
    </LegalScreen>
  );
}
