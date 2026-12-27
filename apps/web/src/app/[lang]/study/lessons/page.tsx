import { askedScript } from "@fluency-arcade/core/features/level-check/levelCheck";
import {
  getPackShell,
  hasScriptLesson,
  loadScriptLetters,
} from "@fluency-arcade/core/packs/index";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { CourseScreen } from "@/components/CourseScreen";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { Skeleton } from "@/components/Skeleton";
import { AreaScreen } from "@/features/hub/AreaScreen";
import { shownPackId } from "@/features/language/packCookie";
import type { TileScript } from "@/features/lessons/ScriptTile";
import { loadTopicCounts } from "@/features/lessons/server/data/lessons";
import { TopicsScreen } from "@/features/lessons/TopicsScreen";
import { loadScreen } from "@/server/data/screen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  // What it shows is the browser's own progress: kept out of search.
  return { title: t("lessons.pageTitle"), robots: { index: false } };
}

/**
 * The topics screen of word lessons (#1299), the hub's LESSONS card:
 * a tile per topic under the shared top bar, open to guests. The shell is
 * static, the ten topics' tiles with their squares' room empty; the tiles
 * stream in once the chosen pack is read, and their squares fill in from
 * the browser's done lessons. A course with a script lesson has its tile
 * first (#1343), which the shell, drawn before the course is known, has not.
 */
export default function LessonsPage() {
  return (
    <Suspense fallback={<Fallback />}>
      <Topics />
    </Suspense>
  );
}

/** The static shell's skeleton. */
async function Fallback() {
  const t = await getTranslations();

  return (
    <AreaFallback screen="lessons">
      <Skeleton status={t("nav.loading")}>
        <TopicsScreen topics={null} />
      </Skeleton>
    </AreaFallback>
  );
}

/** The course's script lesson for its tile (#1343); null for a course with none. */
async function tileScript(packId: string): Promise<TileScript | null> {
  const pack = getPackShell(packId);
  const script = askedScript(pack);

  return script && hasScriptLesson(packId)
    ? {
        script,
        letters: await loadScriptLetters(packId),
        language: pack.meta.target,
      }
    : null;
}

async function Topics() {
  const screen = await loadScreen();
  const packId = shownPackId(screen.packId);
  const [topics, script] = await Promise.all([
    loadTopicCounts(packId),
    tileScript(packId),
  ]);

  return (
    <CourseScreen screen={screen}>
      <AreaScreen screen="lessons">
        <TopicsScreen topics={topics} script={script} />
      </AreaScreen>
    </CourseScreen>
  );
}
