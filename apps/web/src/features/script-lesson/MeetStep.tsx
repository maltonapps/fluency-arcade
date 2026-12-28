"use client";

import type { AskedScript } from "@fluency-arcade/core/features/level-check/levelCheck";
import type {
  LanguageInfo,
  ScriptLetter,
} from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { type CSSProperties, useState } from "react";

import { SpeakerIcon } from "@fluency-arcade/web-ui/components/icons/SpeakerIcon.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { PractiseButton } from "./PractiseButton";

import s from "./script.module.css";

/**
 * MEET n LETTERS: the group's letters as tiles on one row, each with its
 * sound under it (and its meaning, for characters, #1045), the first picked. Tapping a tile picks it and says it
 * (pressed buttons, not a toggle group: tapping the picked tile again says
 * it again). With no voice the tiles stay silent, with no speaker mark.
 */
export function MeetStep({
  script,
  letters,
  language,
  canSay,
  onSay,
  onPractise,
}: {
  script: AskedScript;
  letters: readonly ScriptLetter[];
  language: LanguageInfo;
  canSay: boolean;
  onSay: (text: string) => void;
  onPractise: () => void;
}) {
  const t = useTranslations();

  const [picked, setPicked] = useState(letters.at(0)?.letter);

  return (
    <>
      <h2 className={s.heading}>
        {t(`script.${script}.meet`, { n: letters.length })}
      </h2>
      <div
        role="group"
        aria-label={t("script.meetLabel")}
        className={s.tiles}
        style={{ "--count": letters.length } as CSSProperties}
      >
        {letters.map((letter) => (
          <Button
            key={letter.letter}
            className={s.tile}
            aria-pressed={letter.letter === picked}
            aria-label={
              letter.meaning == null
                ? t("script.letter", {
                    letter: letter.letter,
                    sound: letter.sound,
                  })
                : t("script.character", {
                    letter: letter.letter,
                    sound: letter.sound,
                    meaning: letter.meaning,
                  })
            }
            onClick={() => {
              setPicked(letter.letter);
              onSay(letter.say);
            }}
          >
            {canSay && <SpeakerIcon on className={s.speaker} />}
            <span
              className={s.tileLetter}
              lang={language.code}
              dir={language.dir}
            >
              {letter.letter}
            </span>
            <span className={s.tileSound}>{letter.sound}</span>
            {letter.meaning != null && (
              <span className={s.tileMeaning}>{letter.meaning}</span>
            )}
          </Button>
        ))}
      </div>
      <PractiseButton onPractise={onPractise} />
    </>
  );
}
