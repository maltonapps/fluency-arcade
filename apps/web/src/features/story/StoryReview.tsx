import {
  lineOfPrompt,
  youLineNumber,
} from "@fluency-arcade/core/features/story/scenes";
import { type DuelState, missesOf } from "@fluency-arcade/core/game/duel";
import { langText } from "@fluency-arcade/core/game/types";
import type { LanguagePack, Scene } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import game from "../duel/game.module.css";
import o from "./over.module.css";

/** TO REVIEW: each line missed, in the target language and English, with the answer given struck through. */
export function StoryReview({
  state,
  scene,
  pack,
}: {
  state: DuelState;
  scene: Scene;
  pack: LanguagePack;
}) {
  const t = useTranslations();
  const misses = missesOf(state.rounds);

  if (misses.length === 0) {
    return null;
  }

  return (
    <section className={o.review} aria-labelledby="story-review">
      <h3 id="story-review" className={o.label}>
        {t("story.over.toReview")}
      </h3>
      <ol className={o.rows}>
        {misses.map((miss) => {
          const line = scene.lines[lineOfPrompt(miss.round.promptId)];

          return (
            <li key={miss.round.promptId} className={o.row}>
              <span className={`${o.label} ${o.lineNumber}`}>
                {t("story.over.line", {
                  n: youLineNumber(scene, miss.round.promptId),
                })}
              </span>
              <span className={o.said}>
                <LangSpan
                  t={langText(pack.meta.target, line.target)}
                  className={o.target}
                />
                <span className={o.base}>{line.base}</span>
              </span>
              {miss.reason === "timeout" ? (
                <span className={o.given}>{t("story.over.timedOut")}</span>
              ) : (
                miss.given && (
                  <span className={o.given}>
                    <span className={game.srOnly}>
                      {t("story.over.youSaid")}
                    </span>
                    <s lang={pack.meta.target.code}>{miss.given}</s>
                  </span>
                )
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
