import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
import { shownScenes } from "@fluency-arcade/core/features/story/sceneList";
import { sceneWordIds } from "@fluency-arcade/core/features/story/scenes";
import {
  missedOfParams,
  studyMissedHref,
} from "@fluency-arcade/core/features/study/missedLink";
import { dueOpening } from "@fluency-arcade/core/features/study/studyBoard";
import { studyDeckOf } from "@fluency-arcade/core/features/study/studyExercises";
import { missedStudyIds } from "@fluency-arcade/core/features/study/studySets";
import { offeredTopics } from "@fluency-arcade/core/game/minigames/shared/topicWords";
import { modeName } from "@fluency-arcade/core/game/modeName";
import { loadPack, loadScenes } from "@fluency-arcade/core/packs/index";
import { premiumOnSale } from "@fluency-arcade/server/features/premium/data/premium";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { InScreen } from "@/components/InScreen";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { readChosenPack } from "@/features/language/server/chosenPack";
import { loadFocusDeck } from "@/features/study/server/data/focusDeckPage";
import { loadStudyShelf } from "@/features/study/server/data/studyShelfPage";
import type { LinkedSet } from "@/features/study/studyDealing";
import { StudyScreen } from "@/features/study/StudyScreen";
import {
  StudyBarSkeleton,
  StudySkeleton,
} from "@/features/study/StudySkeleton";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return {
    title: t("study.pageTitle"),
    // Account-only: kept out of search, but crawlable so the noindex is read.
    robots: { index: false },
  };
}

/**
 * Study mode (#764, #1090), at `/study/session` (#1220): the shell is static, the top bar over the
 * options board's skeleton; the screen streams in once the chosen pack,
 * the account and its decks are read (ADR 0018).
 */
export default function StudyPage({
  searchParams,
}: PageProps<"/[lang]/study/session">) {
  return (
    <Suspense
      fallback={
        <AreaFallback screen="study" status={<StudyBarSkeleton />}>
          <StudySkeleton />
        </AreaFallback>
      }
    >
      <InScreen>
        <Shelf searchParams={searchParams} />
      </InScreen>
    </Suspense>
  );
}

async function Shelf({
  searchParams,
}: Pick<PageProps<"/[lang]/study/session">, "searchParams">) {
  // Before a language is chosen study mode, like the top bar, shows the default pack.
  const packId = shownPackId(await readChosenPack());
  const params = await searchParams;
  const [shelf, linked, pack] = await Promise.all([
    readShelf(packId),
    linkedSet(packId, params),
    loadPack(packId),
  ]);

  // `?deck=due`, from the Wordbook's PRACTISE (#1414), opens on DUE when anything
  // is due; `?deck=new`, its link with nothing due, picks its deck as with no link.
  // `link` is the address's own deck, not `linked`, which a refresh empties (#1315).
  return (
    <StudyScreen
      link={JSON.stringify([
        params.deck,
        params.scene,
        params.missed,
        params.from,
      ])}
      topics={offeredTopics(pack, "words")}
      shelf={shelf}
      linked={linked}
      opening={linked?.set ?? dueOpening(params.deck === "due", shelf)}
    />
  );
}

/**
 * The deck a link asks for: a game over's STUDY MISSED (`?missed=&from=`,
 * #925), the missed words the pack has, WEAK SPOTS' MIXED UP or RIGHT
 * BUT SLOW (`?deck=mixed`, `?deck=slow`, #1212), the account's words, or a
 * story mode scene's STUDY step (`?scene=`), the pack's scene if it has
 * that one. Null for none, or nothing to deal.
 */
async function linkedSet(
  packId: string,
  params: Awaited<PageProps<"/[lang]/study/session">["searchParams"]>,
): Promise<LinkedSet | null> {
  const missed = missedOfParams(params);

  if (missed) {
    const [pack, t] = await Promise.all([loadPack(packId), getTranslations()]);
    const itemIds = missedStudyIds(pack, missed.itemIds);
    const game =
      missed.from === "daily"
        ? t("study.missedInDaily")
        : modeName(t, missed.from);

    return itemIds.length > 0
      ? {
          set: "missed",
          itemIds,
          name: t("study.missedIn", { game }),
          deck: studyDeckOf(pack, itemIds),
          href: studyMissedHref(itemIds, missed.from),
        }
      : null;
  }

  if (params.deck === "mixed" || params.deck === "slow") {
    const set = params.deck;
    const [pack, t, itemIds] = await Promise.all([
      loadPack(packId),
      getTranslations(),
      loadFocusDeck(packId, set),
    ]);

    return itemIds.length > 0
      ? {
          set,
          name: t(`study.sets.${set}`),
          deck: studyDeckOf(pack, itemIds),
          href: `/study/session?deck=${set}`,
        }
      : null;
  }

  const [scenes, pack] = await Promise.all([
    loadScenes(packId),
    loadPack(packId),
  ]);
  // A premium story's words are free to study (#1471), but it has no page to come from until premium is on sale.
  const scene = shownScenes(scenes, premiumOnSale()).find(
    (s) => s.id === params.scene,
  );

  return scene
    ? {
        set: "scene",
        id: scene.id,
        name: scene.name,
        deck: studyDeckOf(pack, sceneWordIds(scene)),
        href: `/study/session?scene=${scene.id}`,
      }
    : null;
}

async function readShelf(packId: string) {
  try {
    return await loadStudyShelf(packId);
  } catch (error) {
    // The decks show without counts, STUDY still deals; the cause goes to the server log.
    console.error(error);

    return null;
  }
}
