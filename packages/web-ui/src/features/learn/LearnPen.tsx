import { LangSpan } from "../../components/LangSpan.tsx";
import { PenPicture } from "../red-pen/PenPicture.tsx";
import type { PenSample } from "./learnGamePage.ts";
import type { LearnSite } from "./learnSite.ts";

import l from "./learn.module.css";
import s from "./learnSamples.module.css";

/** Red pen's page sample: one sentence as the board chalks it, its wrong word in the red ring, with what it means and what the word should be. */
export function LearnPen({
  site,
  sample,
}: {
  site: LearnSite;
  sample: PenSample;
}) {
  const { t } = site;
  const { sentence, pen, meaning } = sample;

  return (
    <section
      className={`${l.section} ${l.wordsSection}`}
      aria-labelledby="learn-pen"
    >
      <h2 id="learn-pen" className={l.heading}>
        {t("learn.penHeading")}
      </h2>
      <div className={s.penSample}>
        <LangSpan t={meaning} className={l.grammarMeaning} />
        <PenPicture
          round={{ prompt: sentence, pen }}
          ringed
          className={s.penPicture}
        />
        <span className={l.grammarMeaning}>
          {t("redPen.shouldBe")}{" "}
          <LangSpan
            t={{ ...sentence, text: pen.wrong.right }}
            className={l.grammarForm}
          />
        </span>
      </div>
    </section>
  );
}
