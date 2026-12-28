"use client";

import type { StoryDifficulty } from "@fluency-arcade/core/features/story/storyRounds";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { Scene } from "@fluency-arcade/core/packs/types";
import { useRouter } from "next/navigation";
import { use } from "react";

import { useViewportHeight, viewportVars } from "@/lib/useViewportHeight";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { PortalRoot } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";

import { useChosenPack } from "../language/ChosenPack";
import { StoryGame } from "./StoryGame";

import styles from "../duel/game.module.css";

/**
 * A scene's game at a difficulty, in the chosen pack. It suspends until the
 * pack's words arrive, inside the page's Suspense, whose fallback is the
 * duel's frame. Remounted per difficulty, so START at another level is a
 * fresh game.
 */
export function StoryGameScreen({
  scene,
  difficulty,
  nextSceneId,
}: {
  scene: Scene;
  difficulty: StoryDifficulty;
  /** NEXT SCENE's scene once this one is cleared; null for a guest or when every scene is cleared. */
  nextSceneId: string | null;
}) {
  const router = useRouter();
  const shell = useChosenPack();
  const pack = use(loadPack(shell.meta.id));
  const visible = useViewportHeight();

  return (
    <PortalRoot
      className={styles.page}
      style={{ ...packVars(shell), ...viewportVars(visible) }}
    >
      <StoryGame
        key={`${scene.id}-${difficulty}`}
        pack={pack}
        scene={scene}
        difficulty={difficulty}
        nextSceneId={nextSceneId}
        onBack={() => router.push(`/story/${scene.id}`)}
      />
    </PortalRoot>
  );
}
