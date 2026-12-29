import {
  LETTER_SOUP_ID,
  RED_PEN_ID,
  ROAD_SIGNS_ID,
  WORDBIES_ID,
} from "@fluency-arcade/core/config/game";
import { sceneWordIds } from "@fluency-arcade/core/features/story/scenes";
import {
  type MissedFrom,
  missedOfParams,
} from "@fluency-arcade/core/features/study/missedLink";
import { studyDeckOf } from "@fluency-arcade/core/features/study/studyExercises";
import {
  focusSetOfParam,
  missedStudyIds,
} from "@fluency-arcade/core/features/study/studySets";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { Redirect, useLocalSearchParams } from "expo-router";
import { Suspense, use } from "react";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { useSettings } from "@/features/settings/SettingsProvider";
import { useShownScenes } from "@/features/story/useShownScenes";
import { Study } from "@/features/study/Study";
import type { LinkedSet } from "@/features/study/useStudyBoard";
import { minigameName } from "@/game/minigames/minigameName";
import { WideScreen } from "@/lib/WideScreen";

/** The links study mode reads: a scene's STUDY step, STUDY MISSED's items and game, or MIXED UP's and RIGHT BUT SLOW's STUDY on the Progress page. */
type Params = Partial<
  Record<"scene" | "missed" | "from" | "deck", string | string[] | undefined>
>;

/**
 * Study mode (#780), at `/study/session`, with a linked deck when a link opened it on one: a
 * game over's STUDY MISSED (`?missed=&from=`, #966) or a story mode
 * scene's STUDY step (`?scene=`), DECK opening on it (#1094). From the
 * Progress page's MIXED UP or RIGHT BUT SLOW (`?deck=mixed`,
 * `?deck=slow`, #1213), it opens on that deck, which `Study` reads with the
 * shelf; from the Wordbook's PRACTISE (#1414) on DUE when anything is due
 * (`?deck=due`), else as with no link.
 */
export default function StudyPage() {
  const params = useLocalSearchParams<Params>();
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return (
    <WideScreen frame="menu">
      <Suspense fallback={<Screen>{null}</Screen>}>
        <StudyFor packId={packId} params={params} />
      </Suspense>
    </WideScreen>
  );
}

/**
 * Study mode once the pack's words and scenes are read. The linked deck:
 * the missed words the pack has, or the pack's scene if it has that one;
 * none for neither, or nothing to deal.
 */
function StudyFor({ packId, params }: { packId: string; params: Params }) {
  const t = useTranslations();
  const pack = use(loadPack(packId));
  // A premium story's words are free to study (#1471).
  const scene = useShownScenes(packId).scenes.find(
    (s) => s.id === params.scene,
  );
  const missed = missedOfParams(params);
  const missedIds = missed ? missedStudyIds(pack, missed.itemIds) : [];
  const linked: LinkedSet | null = missed
    ? missedIds.length > 0
      ? {
          set: "missed",
          itemIds: missedIds,
          name: t("study.missedIn", { game: gameName(t, missed.from) }),
          deck: studyDeckOf(pack, missedIds),
        }
      : null
    : scene
      ? {
          set: "scene",
          id: scene.id,
          name: scene.name,
          deck: studyDeckOf(pack, sceneWordIds(scene)),
        }
      : null;

  return (
    <Study
      pack={pack}
      linked={linked}
      focus={focusSetOfParam(params.deck)}
      due={params.deck === "due"}
    />
  );
}

/** The game a MISSED deck came from, by the name the app gives it; Letter soup is a web game (#1290), named for a link from there. */
const gameName = (
  t: ReturnType<typeof useTranslations<never>>,
  from: MissedFrom,
) =>
  from === "daily"
    ? t("study.missedInDaily")
    : from === WORDBIES_ID
      ? t("wordbies.title")
      : from === LETTER_SOUP_ID
        ? t("letterSoup.title")
        : from === RED_PEN_ID
          ? t("redPen.title")
          : from === ROAD_SIGNS_ID
            ? t("roadSigns.title")
            : minigameName(t, from);
