import { LangSpan } from "../../components/LangSpan.tsx";
import type { LearnContent } from "./learnPage.ts";
import type { LearnSite } from "./learnSite.ts";

import l from "./learn.module.css";

/**
 * The learn page's sample grammar points under the pack's total count;
 * nothing when the pack has none. Each one a game offers opens Avalanche
 * run on it (#1031).
 */
export function LearnGrammar({
  site,
  packId,
  grammar,
  count,
}: {
  site: LearnSite;
  packId: string;
  grammar: LearnContent["grammar"];
  count: number;
}) {
  const { t, startGrammar } = site;

  if (grammar.length === 0) {
    return null;
  }

  return (
    <section className={l.section} aria-labelledby="learn-grammar">
      <h2 id="learn-grammar" className={l.heading}>
        {t("learn.grammarHeading", { n: count })}
      </h2>
      <ul className={l.grammar}>
        {grammar.map((g) => {
          const point = (
            <>
              <LangSpan t={g.form} className={l.grammarForm} />
              <LangSpan t={g.meaning} className={l.grammarMeaning} />
            </>
          );

          return (
            <li key={g.id}>
              {g.offered ? (
                startGrammar({
                  packId,
                  grammarId: g.id,
                  className: `${l.grammarPoint} ${l.grammarStart}`,
                  children: point,
                })
              ) : (
                <span className={l.grammarPoint}>{point}</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
