import type { InterfaceLang } from "@fluency-arcade/core/i18n/interfaceLangs";
import { MESSAGES } from "@fluency-arcade/core/i18n/messages";
import {
  type ComponentType,
  lazy,
  type LazyExoticComponent,
  type ReactNode,
} from "react";
import { IntlProvider } from "use-intl";

type Text = ComponentType<{ children: ReactNode }>;

const textIn = (lang: InterfaceLang): LazyExoticComponent<Text> =>
  lazy(async () => {
    const messages = await MESSAGES[lang]();

    return {
      default: ({ children }: { children: ReactNode }) => (
        <IntlProvider locale={lang} messages={messages} timeZone="UTC">
          {children}
        </IntlProvider>
      ),
    };
  });

/**
 * A language's interface text over the page in it. Each is a file of its own,
 * fetched once and kept by the browser: in the loader's data every new window
 * and breakdown would send it again.
 */
export const INTERFACE_TEXT: Record<
  InterfaceLang,
  LazyExoticComponent<Text>
> = {
  en: textIn("en"),
  es: textIn("es"),
  fr: textIn("fr"),
  pl: textIn("pl"),
  de: textIn("de"),
  ja: textIn("ja"),
  zh: textIn("zh"),
  ko: textIn("ko"),
};
