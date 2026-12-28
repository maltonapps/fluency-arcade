"use client";

import type { StoryDifficulty } from "@fluency-arcade/core/features/story/storyRounds";
import { type DuelState, padScore } from "@fluency-arcade/core/game/duel";
import { progressSquares } from "@fluency-arcade/core/game/progressSquares";
import type { LanguagePack, Scene } from "@fluency-arcade/core/packs/types";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { type RefObject, useRef } from "react";

import {
  Button,
  buttonClass,
} from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { NotSaved } from "../duel/NotSaved";
import { useFocusAfterSave } from "../duel/useFocusAfterSave";
import { LineSquares } from "./LineSquares";
import { ArrowIcon } from "./StoryGlyphs";
import { StoryReview } from "./StoryReview";

import game from "../duel/game.module.css";
import o from "./over.module.css";

/**
 * A scene's game over (board St57BOver): SCENE CLEARED or OUT OF HEARTS
 * with the pack's phrase, the score at its difficulty, the line squares and
 * the count, and each line missed to review with the answer given struck
 * through. Cleared offers NEXT SCENE and PLAY AGAIN; lost, START and SCENE.
 */
export function StoryGameOver({
  state,
  pack,
  scene,
  difficulty,
  nextSceneId,
  onStart,
  onRetrySave,
}: {
  state: DuelState;
  pack: LanguagePack;
  scene: Scene;
  difficulty: StoryDifficulty;
  nextSceneId: string | null;
  onStart: () => void;
  /** TRY AGAIN, when the game wasn't saved. */
  onRetrySave: () => void;
}) {
  const t = useTranslations();
  const actionsRef = useRef<HTMLDivElement>(null);
  const cleared = state.hearts.you > 0;
  const squares = progressSquares(state);
  const right = squares.filter((s) => s === "right").length;
  const { target } = pack.meta;
  const phrase = cleared ? pack.feedback.stageClear : pack.feedback.gameOver;

  useFocusAfterSave(state.save, actionsRef);

  return (
    <div className={o.over} role="status">
      <div className={o.head}>
        <div className={o.titleBox}>
          <h2 className={`${o.title} ${cleared ? o.cleared : o.lost}`}>
            {cleared ? t("story.over.cleared") : t("story.over.lost")}
          </h2>
          {phrase && (
            <span className={o.phrase} lang={target.code} dir={target.dir}>
              {phrase}
            </span>
          )}
        </div>
        <div className={o.scoreBox}>
          <span className={o.label}>
            {t("story.over.score", {
              difficulty: t(`story.difficulties.${difficulty}`),
            })}
          </span>
          <span className={o.score}>{padScore(state.score)}</span>
        </div>
        <OverActions
          cleared={cleared}
          sceneId={scene.id}
          nextSceneId={nextSceneId}
          onStart={onStart}
          actionsRef={actionsRef}
        />
      </div>
      <NotSaved save={state.save} onRetry={onRetrySave} />
      <div className={o.lines}>
        <LineSquares
          className={o.squares}
          states={squares}
          label={t("story.over.linesAria", { n: right, total: squares.length })}
        />
        <span className={o.count}>
          {cleared
            ? t("story.over.right", { n: right, total: squares.length })
            : t("story.over.outOn", {
                n: state.rounds.length,
                total: squares.length,
              })}
        </span>
      </div>
      <StoryReview state={state} scene={scene} pack={pack} />
    </div>
  );
}

/**
 * Focus moves to the next action at game over (docs/standards/ui-and-accessibility.md section 6).
 * A callback ref, since React's `autoFocus` skips an `<a>`; defined once here
 * so a re-render doesn't pull focus back.
 */
function focusOnMount(el: HTMLAnchorElement | null) {
  el?.focus();
}

/** Cleared: NEXT SCENE (when there is one) and PLAY AGAIN; lost: START and SCENE. */
function OverActions({
  cleared,
  sceneId,
  nextSceneId,
  onStart,
  actionsRef,
}: {
  cleared: boolean;
  sceneId: string;
  nextSceneId: string | null;
  onStart: () => void;
  actionsRef: RefObject<HTMLDivElement | null>;
}) {
  const t = useTranslations();
  const next = cleared && nextSceneId;

  return (
    <div ref={actionsRef} className={o.actions}>
      {next && (
        <Link
          ref={focusOnMount}
          href={`/story/${nextSceneId}`}
          className={buttonClass(`${game.goldButton} ${o.action}`, "primary")}
        >
          {t("story.over.nextScene")}
          <ArrowIcon to="next" />
        </Link>
      )}
      <Button
        variant={next ? "outlined" : "primary"}
        className={`${next ? "" : game.goldButton} ${o.action}`}
        // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to the next action at game over (docs/standards/ui-and-accessibility.md section 6).
        autoFocus={!next}
        onClick={onStart}
      >
        {cleared ? t("story.over.playAgain") : t("story.over.start")}
      </Button>
      {!cleared && (
        <Link
          href={`/story/${sceneId}`}
          className={buttonClass(o.action, "outlined")}
        >
          <ArrowIcon to="previous" />
          {t("story.over.scene")}
        </Link>
      )}
    </div>
  );
}
