import type { Difficulty } from "@fluency-arcade/core/game/types";

import { LangSpan } from "../../components/LangSpan.tsx";
import type { LearnContent } from "./learnPage.ts";
import type { LearnSite } from "./learnSite.ts";

import l from "./learn.module.css";

/** How many of a difficulty's three bars are lit, and its colour. */
const DIFFICULTY_LOOK: Record<Difficulty, { lit: number; tone: string }> = {
  easy: { lit: 1, tone: l.tonePlayer },
  normal: { lit: 2, tone: l.toneAccent },
  hard: { lit: 3, tone: l.toneRival },
};

/** Where each of the three rising bars starts, in the icon's 9×8 art pixels. */
const BAR_TOPS = [5, 3, 0];

/** The learn page's words by difficulty: a count and sample words per tier. */
export function LearnWords({
  site,
  difficulties,
}: {
  site: LearnSite;
  difficulties: LearnContent["difficulties"];
}) {
  const { t } = site;

  return (
    <section
      className={`${l.section} ${l.wordsSection}`}
      aria-labelledby="learn-words"
    >
      <h2 id="learn-words" className={l.heading}>
        {t("learn.wordsHeading")}
      </h2>
      <div className={l.tiers}>
        {difficulties.map(({ difficulty, count, samples }) => {
          const look = DIFFICULTY_LOOK[difficulty];

          return (
            <div key={difficulty} className={`${l.tier} ${look.tone}`}>
              <div className={l.tierHead}>
                <h3 className={l.tierName}>
                  <DifficultyBars lit={look.lit} />
                  {t(`difficulty.names.${difficulty}`)}
                </h3>
                <span
                  className={l.tierCount}
                  role="img"
                  aria-label={t("learn.wordsCount", { n: count })}
                >
                  {t("learn.tierCount", { n: count })}
                </span>
              </div>
              <ul className={l.tierWords}>
                {samples.map((w) => (
                  <li key={w.id} className={l.tierWord}>
                    <LangSpan t={w.word} className={l.tierTarget} />
                    <LangSpan t={w.meaning} className={l.tierMeaning} />
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Three rising pixel bars, the first `lit` of them lit. */
function DifficultyBars({ lit }: { lit: number }) {
  return (
    <svg
      className={l.bars}
      viewBox="0 0 9 8"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {[0, 1, 2].map((b) => (
        <rect
          key={b}
          className={b < lit ? l.barLit : l.barOff}
          x={b * 3}
          y={BAR_TOPS[b]}
          width={2}
          height={8 - BAR_TOPS[b]}
        />
      ))}
    </svg>
  );
}
