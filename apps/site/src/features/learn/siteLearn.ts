import type { InterfaceText } from "@fluency-arcade/core/i18n/en";
import type { InterfaceLang } from "@fluency-arcade/core/i18n/interfaceLangs";
import { createElement } from "react";
import { createTranslator } from "use-intl";

import type { LearnSite } from "@fluency-arcade/web-ui/features/learn/learnSite.ts";

import { playUrl } from "./playUrl";

/** This website's parts of a Learn page: plain links, PLAY and a grammar point's to the game app at `appUrl`. */
export function siteLearn({
  lang,
  messages,
  appUrl,
}: {
  lang: InterfaceLang;
  messages: InterfaceText;
  appUrl: string;
}): LearnSite {
  return {
    lang,
    t: createTranslator({ locale: lang, messages }),
    Link: "a",
    play: ({ packId, game, className, children }) =>
      createElement(
        "a",
        { href: playUrl(appUrl, { packId, game }), className },
        children,
      ),
    startGrammar: ({ packId, grammarId, className, children }) =>
      createElement(
        "a",
        {
          href: playUrl(appUrl, { packId, game: "typing-race", grammarId }),
          className,
        },
        children,
      ),
  };
}
