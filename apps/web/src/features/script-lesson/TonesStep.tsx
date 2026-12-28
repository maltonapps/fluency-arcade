"use client";

import type {
  LanguageInfo,
  ScriptTone,
} from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { SpeakerIcon } from "@fluency-arcade/web-ui/components/icons/SpeakerIcon.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { PitchLine } from "./PitchLine";
import { PractiseButton } from "./PractiseButton";

import s from "./script.module.css";

/**
 * FOUR TONES (#1045): each tone as a tile, TONE n over its pitch line, its
 * syllable, and the syllable's letter and meaning, the first picked. Tapping
 * a tile picks it and says its letter; with no voice they stay silent, with
 * no speaker mark. PRACTISE opens the tone drill.
 */
export function TonesStep({
  tones,
  language,
  canSay,
  onSay,
  onPractise,
}: {
  tones: readonly ScriptTone[];
  language: LanguageInfo;
  canSay: boolean;
  onSay: (text: string) => void;
  onPractise: () => void;
}) {
  const t = useTranslations();

  const [picked, setPicked] = useState(0);

  return (
    <>
      <h2 className={s.heading}>
        {t("script.tonesHeading", { n: tones.length })}
      </h2>
      <div role="group" aria-label={t("script.tonesLabel")} className={s.tones}>
        {tones.map((tone, i) => (
          <Button
            key={tone.syllable}
            className={s.toneTile}
            aria-pressed={i === picked}
            aria-label={t("script.toneLabel", {
              n: i + 1,
              syllable: tone.syllable,
              example: tone.example,
              meaning: tone.meaning,
            })}
            onClick={() => {
              setPicked(i);
              onSay(tone.example);
            }}
          >
            {canSay && <SpeakerIcon on className={s.speaker} />}
            <span className={s.toneName}>{t("script.tone", { n: i + 1 })}</span>
            <PitchLine tone={i + 1} pitch={tone.pitch} />
            <span className={s.toneSyllable}>{tone.syllable}</span>
            <span className={s.toneExample}>
              <span lang={language.code} dir={language.dir}>
                {tone.example}
              </span>{" "}
              · {tone.meaning}
            </span>
          </Button>
        ))}
      </div>
      <PractiseButton onPractise={onPractise} />
    </>
  );
}
