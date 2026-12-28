import type { InterfaceText } from "@fluency-arcade/core/i18n/en";
import type { InterfaceLang } from "@fluency-arcade/core/i18n/interfaceLangs";

// Types use-intl's keys and locales: a key missing from the English set fails the type check.
declare module "use-intl" {
  interface AppConfig {
    Locale: InterfaceLang;
    Messages: InterfaceText;
  }
}
