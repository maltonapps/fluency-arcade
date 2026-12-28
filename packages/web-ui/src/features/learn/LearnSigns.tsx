import type { Round } from "@fluency-arcade/core/game/types";

import { LangSpan } from "../../components/LangSpan.tsx";
import type { LearnSite } from "./learnSite.ts";

import l from "./learn.module.css";
import s from "./learnSamples.module.css";

/** Road signs' page sample: one word on its sign and the four answers under it, the right one marked. */
export function LearnSigns({
  site,
  sample,
}: {
  site: LearnSite;
  sample: Round;
}) {
  const { t } = site;
  const { prompt, options = [], reveal, answerLang } = sample;

  return (
    <section
      className={`${l.section} ${l.wordsSection}`}
      aria-labelledby="learn-signs"
    >
      <h2 id="learn-signs" className={l.heading}>
        {t("learn.signsHeading")}
      </h2>
      <div className={s.signSample}>
        <LangSpan t={prompt} className={s.sign} />
        <ul className={s.signAnswers}>
          {options.map((option) => (
            <li
              key={option}
              lang={answerLang.code}
              dir={answerLang.dir}
              className={
                option === reveal.text ? l.grammarForm : l.grammarMeaning
              }
            >
              {option}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
