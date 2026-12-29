import { coursesFor } from "@fluency-arcade/core/packs/index";

import { Brand } from "@/components/Brand";
import { InterfaceText } from "@/i18n/InterfaceText";
import { getCurrentUser } from "@/server/data/user";

import { PlayerLangButton, PlayerLangFocus } from "../account/PlayerLangButton";
import { LegalLinks } from "../legal/LegalLinks";
import { ChosenPackProvider } from "./ChosenPack";
import { LanguageStep } from "./LanguageStep";
import { readPlayerLang } from "./server/playerLang";

/**
 * The language step inside its page's Suspense hole: the courses for the
 * player language, with the step's words in it (ADR 0037), whatever the
 * chosen course's language. A signed-in player changes it there with I SPEAK.
 */
export async function LanguageStepScreen({
  packId,
  withBack = false,
}: {
  /** The course the `wd-pack` cookie names, null before one is chosen. */
  packId: string | null;
  withBack?: boolean;
}) {
  const user = await getCurrentUser();
  const lang = await readPlayerLang(user);

  return (
    <ChosenPackProvider packId={packId}>
      <PlayerLangFocus>
        <InterfaceText lang={lang}>
          <LanguageStep
            withBack={withBack}
            courses={coursesFor(lang).map((p) => p.id)}
            brand={<Brand place="languageStep" />}
            playerLang={
              // Another account's open dialog isn't this one's.
              user && (
                <PlayerLangButton key={user.id} account={user.id} lang={lang} />
              )
            }
            legalLinks={<LegalLinks locale={lang} />}
          />
        </InterfaceText>
      </PlayerLangFocus>
    </ChosenPackProvider>
  );
}
