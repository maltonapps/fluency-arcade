import type { InterfaceLang } from "@fluency-arcade/core/i18n/interfaceLangs";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { createElement } from "react";

import type { LearnSite } from "@fluency-arcade/web-ui/features/learn/learnSite.ts";

import { LearnGrammarStart } from "./LearnGrammarStart";
import { LearnPlay } from "./LearnPlay";

/** This app's parts of a Learn page in `lang`: Next.js's links, and starts that choose the pack first. */
export async function webLearnSite(lang: InterfaceLang): Promise<LearnSite> {
  return {
    lang,
    t: await getTranslations({ locale: lang }),
    Link,
    play: (props) => createElement(LearnPlay, props),
    startGrammar: (props) => createElement(LearnGrammarStart, props),
  };
}
