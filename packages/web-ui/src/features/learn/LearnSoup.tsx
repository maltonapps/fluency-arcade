import { LangSpan } from "../../components/LangSpan.tsx";
import type { SoupSample } from "./learnGamePage.ts";
import type { LearnSite } from "./learnSite.ts";

import l from "./learn.module.css";

/** Letter soup's page sample: clues as a bowl shows them once found, each meaning with the word the pot hid for it. */
export function LearnSoup({
  site,
  samples,
}: {
  site: LearnSite;
  samples: SoupSample[];
}) {
  const { t } = site;

  return (
    <section
      className={`${l.section} ${l.wordsSection}`}
      aria-labelledby="learn-soup"
    >
      <h2 id="learn-soup" className={l.heading}>
        {t("learn.soupHeading")}
      </h2>
      <ul className={l.grammar}>
        {samples.map((s) => (
          <li key={s.id} className={l.grammarPoint}>
            <LangSpan t={s.meaning} className={l.grammarMeaning} />
            <LangSpan t={s.word} className={l.grammarForm} />
          </li>
        ))}
      </ul>
    </section>
  );
}
