import { sceneWordIds } from "@fluency-arcade/core/features/story/scenes";
import type { StoryDifficulty } from "@fluency-arcade/core/features/story/storyRounds";
import { langText } from "@fluency-arcade/core/game/types";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import type { Scene } from "@fluency-arcade/core/packs/types";
import { getTranslations } from "next-intl/server";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import { MenuScreen } from "../../components/MenuScreen";
import { MenuAccountCorner } from "../account/AccountCorner";
import { AreaBar } from "../hub/AreaBar";
import { PlayPanel } from "./PlayPanel";
import { SceneSteps } from "./SceneSteps";
import { CheckIcon } from "./StoryGlyphs";
import { SceneIcon } from "./StoryIcons";

import s from "./story.module.css";

/**
 * A scene's page (board St57BStart): its name and counts, CLEARED and the
 * hardest difficulty once cleared, the steps LISTEN, WORDS and STUDY, and
 * PLAY THE SCENE with its difficulty and START.
 */
export async function SceneScreen({
  packId,
  scene,
  cleared,
}: {
  packId: string;
  scene: Scene;
  /** The hardest difficulty the account cleared it at; null when not cleared, or for a guest. */
  cleared: StoryDifficulty | null;
}) {
  const t = await getTranslations();
  const { target } = getPackShell(packId).meta;
  const words = sceneWordIds(scene).length;

  return (
    <MenuScreen>
      <AreaBar
        screen="story"
        scene={{ name: scene.name.toUpperCase(), back: "/story" }}
        account={<MenuAccountCorner />}
      />
      <main className={s.body}>
        <div className={`${s.board} ${s.start}`}>
          <div className={s.head}>
            <span className={s.headArt}>
              <SceneIcon icon={scene.icon} className={s.headIcon} />
            </span>
            <span className={s.headText}>
              <h2 className={s.headName}>{scene.name.toUpperCase()}</h2>
              <span className={s.headMeta}>
                <LangSpan t={langText(target, scene.target)} /> ·{" "}
                {t("story.counts", { lines: scene.lines.length, words })}
              </span>
            </span>
            {cleared && (
              <span className={`${s.chip} ${s.chipCleared}`}>
                <CheckIcon />
                {t("story.clearedAt", {
                  difficulty: t(`story.difficulties.${cleared}`),
                })}
              </span>
            )}
          </div>
          <SceneSteps packId={packId} sceneId={scene.id} words={words} />
          <PlayPanel sceneId={scene.id} />
        </div>
      </main>
    </MenuScreen>
  );
}
