import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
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
import type { TileScript } from "@/features/lessons/ScriptTile";
import { SendHeldLessons } from "@/features/lessons/SendHeldLessons";
import { loadTopicCounts } from "@/features/lessons/server/data/lessons";
import { loadLessonsDone } from "@/features/lessons/server/data/lessonsDonePage";
import { TopicsScreen } from "@/features/lessons/TopicsScreen";
import { loadScreen } from "@/server/data/screen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  // What it shows is the player's own progress: kept out of search.
  return { title: t("lessons.pageTitle"), robots: { index: false } };
}

/**
 * The topics screen of word lessons (#1299), the hub's LESSONS card:
 * a tile per topic under the shared top bar, open to guests. The shell is
 * static, the ten topics' tiles with their squares' room empty; the tiles
 * stream in once the chosen pack is read, with the account's done lessons
 * (#1480), and those the browser still holds fill in and are sent to it. A course with a script lesson has its tile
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
  const { user } = screen.account;
  const [topics, script, kept] = await Promise.all([
    loadTopicCounts(packId),
    tileScript(packId),
    user ? loadLessonsDone(user.id, packId) : {},
  ]);

  return (
    <CourseScreen screen={screen}>
      <AreaScreen screen="lessons">
        <TopicsScreen topics={topics} script={script} kept={kept} />
      </AreaScreen>
      {user && <SendHeldLessons account={user.id} />}
    </CourseScreen>
  );
}
