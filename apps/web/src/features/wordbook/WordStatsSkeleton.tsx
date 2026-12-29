"use client";

import { useTranslations } from "next-intl";

import { StatsKey } from "@fluency-arcade/web-ui/features/wordbook/StatsKey.tsx";
import { WordStatsFrame } from "@fluency-arcade/web-ui/features/wordbook/WordStatsParts.tsx";
import { RangeSwitch } from "@fluency-arcade/web-ui/features/wordbook/WordStatsSwitches.tsx";

import w from "@fluency-arcade/web-ui/features/wordbook/wordbook.module.css";
import c from "@fluency-arcade/web-ui/features/wordbook/wordCard.module.css";
import s from "@fluency-arcade/web-ui/features/wordbook/wordStatsPage.module.css";

import d from "../duel/game.module.css";

/** A head block's text: one letter, drawn in the block's colour, so the block takes its line's height in the loaded text's font. */
const BLANK = "x";

/** BY GAME rows the skeleton holds room for. */
const ROWS = 2;

/**
 * A word stats page while it loads (round 72 v2, loading board): the card
 * with its range switch, section heads and key in place, no range on, and
 * the word, counts, chips and charts as flat blocks at their final heights.
 * `shell` is the page's static shell: it brings its own `<main>`.
 */
export function WordStatsSkeleton({ shell = false }: { shell?: boolean }) {
  const t = useTranslations();
  const skeleton = (
    <>
      <p className={d.srOnly} role="status">
        {t("wordStats.loading")}
      </p>
      <div inert>
        <WordStatsFrame
          head={
            <>
              <div className={s.head}>
                <h2 className={`${s.word} ${s.wordBlock}`}>{BLANK}</h2>
                <span className={`${s.meaning} ${s.meaningBlock}`}>
                  {BLANK}
                </span>
                <span className={`${c.tag} ${s.tagBlock}`}>{BLANK}</span>
              </div>
              <p className={`${s.score} ${s.scoreBlock}`}>
                {/* The counts, then LAST SEEN: a line each on a phone. */}
                <span>{BLANK}</span>
                <span>{BLANK}</span>
              </p>
            </>
          }
        >
          <div className={s.controls}>
            <RangeSwitch t={t} range={null} />
            <span className={s.chipsBlock} />
          </div>
          <section className={s.section}>
            <h3 className={s.sectionHead}>{t("wordStats.typicalSpeed")}</h3>
            <span className={`${s.big} ${s.block}`} />
            <p className={`${s.axis} ${s.axisBlock}`}>{BLANK}</p>
          </section>
          <section className={s.section}>
            <h3 className={s.sectionHead}>{t("wordbook.card.byGame")}</h3>
            <ul className={s.games}>
              {Array.from({ length: ROWS }, (_, i) => (
                <li key={i} className={s.game}>
                  <span className={s.gameName}>
                    <span className={`${s.way} ${s.nameBlock}`} />
                    <span className={`${s.count} ${s.countBlock}`} />
                  </span>
                  <span className={`${s.mini} ${s.block}`} />
                  <span className={s.typical}>
                    <span className={`${s.typicalValue} ${s.typicalBlock}`} />
                    <span className={s.typicalLabel}>
                      {t("wordbook.card.typical")}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <StatsKey />
        </WordStatsFrame>
      </div>
    </>
  );

  return shell ? <main className={w.body}>{skeleton}</main> : skeleton;
}
