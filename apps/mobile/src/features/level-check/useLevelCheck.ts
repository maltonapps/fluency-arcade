import { FLASHCARDS_ID } from "@fluency-arcade/core/config/game";
import {
  askedScript,
  type Band,
  FIRST_WHERE,
  firstStep,
  levelCheck,
  type LevelCheckAction,
  type LevelCheckState,
  SCRIPT_ANSWERS,
  type ScriptAnswer,
  WHERE_ANSWERS,
  type WhereAnswer,
} from "@fluency-arcade/core/features/level-check/levelCheck";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useNavigation, useRouter } from "expo-router";
import { use, useReducer, useState } from "react";

import { saveGame } from "@/features/duel/accountSaves";
import { opensScriptLesson } from "@/features/script/lessonPacks";
import { useSettings } from "@/features/settings/SettingsProvider";
import { wordbookQuery } from "@/features/wordbook/wordbookQueries";
import { useDeviceBack } from "@/lib/useDeviceBack";
import { useInFlight } from "@/lib/useInFlight";

import { madeUpQuery } from "./levelQueries";
import { firstOf, withBack } from "./stepHistory";
import { knownWordsSave, opensTopics } from "./topicFlow";

/**
 * The level check's pack, state and ways out (#792, #1039): `finish` sets
 * the level found (none on SKIP) and leaves, `start` sets it and opens
 * TOPICS YOU KNOW? on a pack that offers topics, `leave` saves the words its
 * topic bands proved and leaves (`leaving` meanwhile), `begin` starts the
 * bands at WHERE ARE YOU?'s answer (BRAND NEW: EASY and done), `readScript`
 * answers CAN YOU READ …? (NOT YET: as BRAND NEW, then the script lesson
 * where the pack has one, #1046). Android's back goes to the step before,
 * its answers kept, and leaves only from the first (#1397). `onDone` follows every way out. Suspends until
 * the pack's words and made-up words have loaded.
 */
export function useLevelCheck(
  packId: string,
  onDone: (() => void) | undefined,
) {
  const { setLevelResult, finishLevelCheck } = useSettings();
  const queryClient = useQueryClient();
  const leaving = useInFlight<"leave" | "lesson">();
  const navigation = useNavigation();
  const router = useRouter();
  // One promise per pack (`loadPack` shares it), so `use` waits once.
  const pack = use(loadPack(packId));
  const { data: madeUp } = useSuspenseQuery(madeUpQuery(packId));
  const deck = { pack, madeUp };
  const [{ now: state, before }, dispatch] = useReducer(
    withBack<LevelCheckState, LevelCheckAction>(
      (s, a) => levelCheck(deck, s, a),
      ["toggle"],
    ),
    pack,
    (p) => firstOf(firstStep(p)),
  );
  // WHERE ARE YOU?'s answer, kept here so it still shows when back returns to it.
  const [where, setWhere] = useState<WhereAnswer>(FIRST_WHERE);
  const script = askedScript(pack);
  // TOPICS YOU KNOW? comes after the result on a pack that offers topics (#1039).
  const topicsFollow = opensTopics(pack);

  // TOPICS YOU KNOW? goes back through its own steps first (`TopicCheck`).
  useDeviceBack(before.length > 0 && state.step !== "topics", () =>
    dispatch("back"),
  );

  /** Sets the level found (none on SKIP) and leaves the check; nothing while a save is leaving, as on the web. */
  const finish = (level: number | null) => {
    if (leaving.busy !== null) {
      return;
    }

    finishLevelCheck(level);
    onDone?.();
  };

  /** START PLAYING, or CONTINUE where topics follow: sets the level found, then TOPICS YOU KNOW? where the pack offers topics. */
  const start = (level: number) => {
    if (!topicsFollow) {
      finish(level);

      return;
    }

    setLevelResult(level);
    dispatch({ type: "topics" });
  };

  /**
   * Saves the words TOPICS YOU KNOW? proved, if any, then leaves; offline, it
   * leaves unsaved. A player who went back meanwhile isn't moved again.
   */
  const saveAndLeave = async (saved: readonly string[]) => {
    const save = knownWordsSave(randomUUID(), packId, saved);

    if (
      save &&
      (await saveGame(queryClient, { packId, minigameId: FLASHCARDS_ID }, save))
    ) {
      await queryClient.invalidateQueries(wordbookQuery(packId));
    }

    finishLevelCheck(null);

    // The system back can leave while the save runs; then this screen is gone.
    if (navigation.isFocused()) {
      onDone?.();
    }
  };

  const leave = (saved: readonly string[]) => {
    if (leaving.start("leave")) {
      void saveAndLeave(saved);
    }
  };

  const begin = (band: Band | null) => {
    if (band === null) {
      finish(0);

      return;
    }

    dispatch({ type: "begin", band, seed: String(Math.random()) });
  };

  /**
   * YES goes on to WHERE ARE YOU?; NOT YET is BRAND NEW: Easy and done, then
   * the script lesson on top of wherever the check left to.
   */
  const readScript = (answer: ScriptAnswer) => {
    const where = SCRIPT_ANSWERS[answer];

    if (where === null) {
      dispatch({ type: "readsScript" });
    } else if (opensScriptLesson(pack)) {
      // Once per press: a double tap's second CONTINUE would push a second lesson.
      if (leaving.start("lesson")) {
        finishLevelCheck(0);
        onDone?.();
        router.push("/read");
      }
    } else {
      begin(WHERE_ANSWERS[where]);
    }
  };

  return {
    pack,
    deck,
    state,
    dispatch,
    script,
    where,
    setWhere,
    topicsFollow,
    leaving: leaving.busy !== null,
    finish,
    start,
    leave,
    begin,
    readScript,
  };
}
