"use client";

import type { SceneWord } from "@fluency-arcade/core/features/story/scenes";
import { langText } from "@fluency-arcade/core/game/types";
import { withoutClarifier } from "@fluency-arcade/core/lib/matching";
import type { LanguageInfo } from "@fluency-arcade/core/packs/types";
import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { SpeakerIcon } from "../../components/icons/SpeakerIcon";
import { Button } from "../../components/ui/Button";
import { useVoices } from "../sound/useVoices";
import { sayLine } from "./sceneSpeech";
import { markStep } from "./storySettings";

import s from "./story.module.css";

/**
 * WORDS' cards, each saying its word in the device's voice on its speaker
 * button. Opening them ticks the scene's WORDS step for the session.
 */
export function SceneWordCards({
  packId,
  sceneId,
  target,
  words,
}: {
  packId: string;
  sceneId: string;
  target: LanguageInfo;
  words: SceneWord[];
}) {
  const t = useTranslations();
  const voices = useVoices();

  useEffect(() => {
    markStep(packId, sceneId, "words");
  }, [packId, sceneId]);

  return (
    <ul className={s.wordCards}>
      {words.map((word) => (
        <li key={word.id} className={s.wordCard}>
          <LangSpan
            t={langText(target, word.target)}
            className={s.wordTarget}
          />
          <span className={s.wordBase}>{word.base}</span>
          {word.note && <span className={s.wordNote}>{word.note}</span>}
          {voices && (
            <Button
              variant="icon"
              className={s.wordSay}
              aria-label={t("story.say", { word: word.target })}
              onClick={() =>
                sayLine(withoutClarifier(word.target), target.code, () => {})
              }
            >
              <SpeakerIcon on className={s.wordSayIcon} />
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
