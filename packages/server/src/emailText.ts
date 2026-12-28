import { GAME_NAME } from "@fluency-arcade/core/config/game";
import type { InterfaceLang } from "@fluency-arcade/core/i18n/interfaceLangs";
import { MESSAGES } from "@fluency-arcade/core/i18n/messages";
import { createTranslator } from "use-intl/core";

/** The emails the server sends, each a key of `emails` in the interface text. */
export const EMAIL_KINDS = ["confirm", "reset", "existing"] as const;
export type EmailKind = (typeof EMAIL_KINDS)[number];

/** An email's subject and plain text in an interface language, with its one link. */
export async function emailText(
  lang: InterfaceLang,
  kind: EmailKind,
  link: string,
) {
  const t = createTranslator({
    locale: lang,
    messages: await MESSAGES[lang](),
    namespace: "emails",
  });

  return {
    subject: t(`${kind}.subject`, { game: GAME_NAME }),
    text: t(`${kind}.body`, { game: GAME_NAME, link }),
  };
}
