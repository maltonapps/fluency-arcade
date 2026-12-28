import type { InterfaceText } from "./en.ts";
import type { InterfaceLang } from "./interfaceLangs.ts";

/** Each interface language's messages, loaded only when that language is shown. */
export const MESSAGES: Record<InterfaceLang, () => Promise<InterfaceText>> = {
  en: async () => (await import("./en.ts")).en,
  es: async () => (await import("./es.ts")).es,
  fr: async () => (await import("./fr.ts")).fr,
  pl: async () => (await import("./pl.ts")).pl,
  de: async () => (await import("./de.ts")).de,
  ja: async () => (await import("./ja.ts")).ja,
  zh: async () => (await import("./zh.ts")).zh,
  ko: async () => (await import("./ko.ts")).ko,
};
