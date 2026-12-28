import { LangSpan } from "../../components/LangSpan.tsx";
import type { GameSample } from "./learnPage.ts";
import type { LearnSite } from "./learnSite.ts";

import l from "./learn.module.css";

/** A minigame card's real item, drawn like a small picture of a round. */
export function LearnGameSample({
  site,
  sample,
}: {
  site: LearnSite;
  sample: GameSample;
}) {
  const { t } = site;

  switch (sample.id) {
    case "word-strike":
      return (
        <span className={`${l.sample} ${l.sampleStrike}`}>
          <LangSpan t={sample.word} className={l.sampleWord} />
          <span className={l.sampleArrow} aria-hidden="true">
            &gt;
          </span>
          <LangSpan t={sample.meaning} className={l.sampleAnswer} />
        </span>
      );
    case "gap-guard":
      return (
        <span
          className={`${l.sample} ${l.sampleGap}`}
          lang={sample.answer.lang}
          dir={sample.answer.dir}
        >
          {sample.before.text}
          <span className={l.sampleBlank}>{sample.answer.text}</span>
          {sample.after.text}
        </span>
      );
    case "multiple-choice":
      return (
        <span className={l.sampleChoices}>
          {sample.options.map((o, i) => (
            <LangSpan
              key={o.text}
              t={o}
              className={i === 0 ? l.choiceRight : l.choice}
            />
          ))}
        </span>
      );
    case "matching-pairs":
      return (
        <span
          className={l.sampleTiles}
          role="group"
          aria-label={t("learn.pairsLabel")}
        >
          {sample.tiles.map((tile) => (
            <LangSpan
              key={`${tile.text.lang}:${tile.text.text}`}
              t={tile.text}
              className={tile.picked ? l.tilePicked : l.tile}
            />
          ))}
        </span>
      );
    case "sentence-building":
      return (
        <span className={l.sampleSentence}>
          {sample.words.map((w, i) => (
            <LangSpan
              key={`${i}:${w.text}`}
              t={w}
              className={
                i === sample.words.length - 1 ? l.wordToPlace : l.wordPlaced
              }
            />
          ))}
        </span>
      );
  }
}
