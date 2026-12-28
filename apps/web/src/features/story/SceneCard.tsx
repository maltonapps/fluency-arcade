"use client";

import type { SceneState } from "@fluency-arcade/core/features/story/sceneList";
import { langText } from "@fluency-arcade/core/game/types";
import type { Scene } from "@fluency-arcade/core/packs/types";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { LockIcon } from "@fluency-arcade/web-ui/components/icons/LockIcon.tsx";
import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { useMenuScreen } from "../../components/MenuScreen";
import { LockedLink } from "../premium/LockedLink";
import { PlayIcon } from "../study/DeckIcons";
import { CheckIcon } from "./StoryGlyphs";
import { SceneIcon } from "./StoryIcons";

import s from "./story.module.css";

const CARD_CLASS: Record<SceneState, string> = {
  cleared: s.sceneCard,
  next: `${s.sceneCard} ${s.sceneNext}`,
  later: s.sceneCard,
  locked: `${s.sceneCard} ${s.sceneLocked}`,
  premium: `${s.sceneCard} ${s.sceneLocked}`,
};

/** A scene's chip: CLEARED, PLAY (lit for the next scene, outlined after it), or the lock. */
function SceneChip({ state }: { state: SceneState }) {
  const t = useTranslations();

  switch (state) {
    case "cleared":
      return (
        <span className={`${s.chip} ${s.chipCleared}`}>
          <CheckIcon />
          {t("story.cleared")}
        </span>
      );
    case "next":
      return (
        <span className={`${s.chip} ${s.chipNext}`}>
          {t("story.play")} <PlayIcon />
        </span>
      );
    case "later":
      return (
        <span className={`${s.chip} ${s.chipLater}`}>
          {t("story.play")} <PlayIcon />
        </span>
      );
    case "locked":
    case "premium":
      return (
        <span className={s.lock}>
          <LockIcon className={s.glyph} />
        </span>
      );

    default: {
      const unhandled: never = state;

      throw new Error(`Unknown scene state ${String(unhandled)}`);
    }
  }
}

/**
 * One scene on the list (board St57BScenes): its icon, number, names and
 * counts, and its chip. It opens the scene's page; a guest's locked scene
 * opens sign-in instead, and a premium story locked for a free account the
 * premium screen (#1471).
 */
export function SceneCard({
  scene,
  number,
  counts,
  state,
}: {
  scene: Scene;
  number: number;
  /** Its line and word counts, "8 lines · 11 words". */
  counts: string;
  state: SceneState;
}) {
  const t = useTranslations();
  const { pack, openSignIn } = useMenuScreen();
  const face = (
    <>
      <span className={s.sceneArt}>
        <SceneIcon icon={scene.icon} className={s.sceneIcon} />
      </span>
      <span className={s.sceneText}>
        <span className={s.sceneNumber}>
          {t("story.sceneNumber", { n: number })}
        </span>
        <span className={s.sceneName}>{scene.name.toUpperCase()}</span>
        <span className={s.sceneTarget}>
          <LangSpan t={langText(pack.meta.target, scene.target)} />
        </span>
        <span className={s.sceneCounts}>{counts}</span>
      </span>
      <SceneChip state={state} />
    </>
  );

  if (state === "locked") {
    return (
      <Button
        className={CARD_CLASS.locked}
        aria-label={`${scene.name}: ${t("story.lockedAria")}`}
        onClick={openSignIn}
      >
        {face}
      </Button>
    );
  }

  if (state === "premium") {
    return (
      <LockedLink
        name={scene.name}
        from="/story"
        className={CARD_CLASS.premium}
      >
        {face}
      </LockedLink>
    );
  }

  return (
    <Link href={`/story/${scene.id}`} className={CARD_CLASS[state]}>
      {face}
    </Link>
  );
}
