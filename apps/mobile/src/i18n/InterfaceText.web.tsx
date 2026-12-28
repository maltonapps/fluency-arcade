import type { InterfaceText as Messages } from "@fluency-arcade/core/i18n/en";
import type { InterfaceLang } from "@fluency-arcade/core/i18n/interfaceLangs";
import { type ReactNode, use } from "react";
import { IntlProvider } from "use-intl";

/** Each interface language's messages, in a file of its own that the browser reads when the language is chosen. */
const LOADERS: Record<InterfaceLang, () => Promise<Messages>> = {
  en: async () => (await import("@fluency-arcade/core/i18n/en")).en,
  es: async () => (await import("@fluency-arcade/core/i18n/es")).es,
  fr: async () => (await import("@fluency-arcade/core/i18n/fr")).fr,
  pl: async () => (await import("@fluency-arcade/core/i18n/pl")).pl,
  de: async () => (await import("@fluency-arcade/core/i18n/de")).de,
  ja: async () => (await import("@fluency-arcade/core/i18n/ja")).ja,
  ko: async () => (await import("@fluency-arcade/core/i18n/ko")).ko,
  zh: async () => (await import("@fluency-arcade/core/i18n/zh")).zh,
};

const loaded = new Map<InterfaceLang, Promise<Messages>>();

/** Reads a language's messages; a failed read is forgotten, so the next try reads again. */
async function read(lang: InterfaceLang): Promise<Messages> {
  try {
    return await LOADERS[lang]();
  } catch (error) {
    loaded.delete(lang);
    throw error;
  }
}

/** A language's messages: one promise each, which `use` reads again on every render. */
function messagesIn(lang: InterfaceLang): Promise<Messages> {
  const messages = loaded.get(lang) ?? read(lang);

  loaded.set(lang, messages);

  return messages;
}

/**
 * Its children's interface text in `lang`, as on the phone
 * (`InterfaceText.tsx`), waiting for that one language's messages.
 */
export function InterfaceText({
  lang,
  children,
}: {
  lang: InterfaceLang;
  children: ReactNode;
}) {
  return (
    <IntlProvider locale={lang} messages={use(messagesIn(lang))} timeZone="UTC">
      {children}
    </IntlProvider>
  );
}
