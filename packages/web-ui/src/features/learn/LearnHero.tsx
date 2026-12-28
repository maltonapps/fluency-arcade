import type { PackShell } from "@fluency-arcade/core/packs/types";

import { languageList } from "../../lib/seo.ts";
import type { LearnContent } from "./learnPage.ts";
import { LearnPlay } from "./LearnPlay.tsx";
import type { LearnSite } from "./learnSite.ts";

import l from "./learn.module.css";

/** The page's opening: the language's own name, what the pack holds, and PLAY. */
export function LearnHero({
  site,
  packId,
  pack,
  counts,
}: {
  site: LearnSite;
  packId: string;
  pack: PackShell;
  counts: LearnContent["counts"];
}) {
  const { lang, t } = site;

  const { target, base } = pack.meta;
  const parts = [
    t("learn.words", { n: counts.words, language: target.name }),
    ...(counts.sentences > 0
      ? [t("learn.sentences", { n: counts.sentences })]
      : []),
    ...(counts.grammar > 0 ? [t("learn.grammar", { n: counts.grammar })] : []),
  ];

  return (
    <section className={l.hero}>
      <span className={l.eyebrow}>
        {t("learn.eyebrow", {
          language: target.name.toUpperCase(),
          base: base.name.toUpperCase(),
        })}
      </span>
      <h1 className={l.name} lang={target.code} dir={target.dir}>
        {target.nativeName}
      </h1>
      <p className={l.lead}>
        {t("learn.lead", {
          counts: languageList(parts, lang),
        })}
      </p>
      <LearnPlay site={site} packId={packId} size="hero" />
    </section>
  );
}
