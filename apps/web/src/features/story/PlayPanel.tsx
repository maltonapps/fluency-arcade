"use client";

import { STORY_DIFFICULTIES } from "@fluency-arcade/core/config/game";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { buttonClass } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { ToggleGroup } from "@fluency-arcade/web-ui/components/ui/ToggleGroup.tsx";

import { storyDifficulty } from "./storySettings";

import s from "./story.module.css";

/**
 * Step 4, PLAY THE SCENE (board St57BStart): the difficulty, the last one
 * picked in this browser (else EASY), and START.
 */
export function PlayPanel({ sceneId }: { sceneId: string }) {
  const t = useTranslations();
  const difficulty = storyDifficulty.useValue();

  return (
    <section className={s.play} aria-labelledby="play-scene">
      <div className={s.playPick}>
        <h3 id="play-scene" className={s.playTitle}>
          <span className={`${s.stepNumber} ${s.playNumber}`}>4</span>
          {t("story.steps.play")}
        </h3>
        <ToggleGroup
          label={t("story.difficultyLabel")}
          options={STORY_DIFFICULTIES}
          value={difficulty}
          onValueChange={storyDifficulty.set}
          className={s.difficulty}
          optionClassName={() => s.difficultyOption}
          renderOption={(d) => t(`story.difficulties.${d}`)}
        />
      </div>
      <Link
        href={`/story/${sceneId}/play/${difficulty}`}
        className={buttonClass(s.startButton, "primary", "menu")}
      >
        {t("story.start")}
      </Link>
    </section>
  );
}
