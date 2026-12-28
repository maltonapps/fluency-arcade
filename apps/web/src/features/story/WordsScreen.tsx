import type { SceneWord } from "@fluency-arcade/core/features/story/scenes";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import type { Scene } from "@fluency-arcade/core/packs/types";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { MenuScreen } from "../../components/MenuScreen";
import { MenuAccountCorner } from "../account/AccountCorner";
import { AreaBar } from "../hub/AreaBar";
import { SceneWordCards } from "./SceneWordCards";
import { ArrowIcon } from "./StoryGlyphs";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

import s from "./story.module.css";

/**
 * WORDS (board St57BWords): the scene's words, each with its English, the
 * pack's note and a speaker button, and NEXT: STUDY to study them.
 */
export async function WordsScreen({
  packId,
  scene,
  words,
}: {
  packId: string;
  scene: Scene;
  words: SceneWord[];
}) {
  const t = await getTranslations();
  const { target } = getPackShell(packId).meta;

  return (
    <MenuScreen>
      <AreaBar
        screen="story"
        scene={{ name: scene.name.toUpperCase(), back: `/story/${scene.id}` }}
        account={<MenuAccountCorner />}
      />
      <main className={s.body}>
        <div className={`${s.board} ${s.words}`}>
          <h2 className={s.wordsTitle}>
            {t("story.wordsTitle", { n: words.length })}
          </h2>
          <SceneWordCards
            packId={packId}
            sceneId={scene.id}
            target={target}
            words={words}
          />
          <div className={s.wordsFoot}>
            <Link
              href={`/study/session?scene=${scene.id}`}
              className={`${u.button} ${u.primary} ${s.nextStudy}`}
            >
              {t("story.nextStudy")}
              <ArrowIcon to="next" />
            </Link>
          </div>
        </div>
      </main>
    </MenuScreen>
  );
}
