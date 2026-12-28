import {
  type BreakdownGrammar,
  breakdownParts,
} from "@fluency-arcade/core/features/story/scenes";
import { langText } from "@fluency-arcade/core/game/types";
import type { LanguageInfo, SceneLine } from "@fluency-arcade/core/packs/types";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import s from "./listen.module.css";

/**
 * LISTEN's BREAKDOWN (#783): the line's parts in order, each in the target
 * language with its meaning beside it and, after that (under it on a
 * phone), the pack's grammar point (its target and English) and the part's
 * note. Keyed by the line, so its list is fixed while shown.
 */
export function LineBreakdown({
  line,
  grammar,
  target,
}: {
  line: SceneLine;
  grammar: readonly BreakdownGrammar[];
  target: LanguageInfo;
}) {
  return (
    <ul className={s.parts}>
      {breakdownParts(line, grammar).map(({ point, ...part }, i) => (
        <li key={i} className={s.part}>
          <span className={s.partText}>
            <LangSpan t={langText(target, part.text)} />
          </span>
          <span className={s.partBase}>{part.base}</span>
          {(point ?? part.note) && (
            <span className={s.partMore}>
              {point && (
                <span className={s.partGrammar}>
                  <LangSpan t={langText(target, point.target)} /> · {point.base}
                </span>
              )}
              {part.note && <span>{part.note}</span>}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
