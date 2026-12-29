import type { AskedScript } from "@fluency-arcade/core/features/level-check/levelCheck";
import {
  barGroup,
  hasChart,
} from "@fluency-arcade/core/features/script/scriptLesson";
import type {
  LanguageInfo,
  PackShell,
  ScriptTone,
} from "@fluency-arcade/core/packs/types";
import { useSuspenseQuery } from "@tanstack/react-query";
import { StyleSheet } from "react-native";

import { Screen } from "@/components/Screen";
import { StepScroll } from "@/features/level-check/StepScroll";
import { useNoHeldEnter } from "@/lib/useNoHeldEnter";

import { ChartStrip } from "./ChartStrip";
import { DoneStep } from "./DoneStep";
import { DrillStep } from "./DrillStep";
import { scriptLessonQuery } from "./lessonPacks";
import { MeetStep } from "./MeetStep";
import { ScriptBar } from "./ScriptBar";
import { ToneDrillStep } from "./ToneDrillStep";
import { TonesStep } from "./TonesStep";
import { useScriptLesson } from "./useScriptLesson";

/**
 * The script lesson (#1046, the web's #995, round 71 option D at phone
 * size): the chart strip over each group's MEET and drill, then the end.
 * A pack with tones opens on them and their drill (Chinese, round 71 option
 * A, #1053), and its characters have no chart strip. `onLeave` is BACK,
 * SKIP and PLAY: back where the level check that opened it would have
 * gone, or to the topics screen whose tile did (#1342). Suspends until the lesson and the device's voices are known.
 */
export function ScriptLesson({
  pack,
  script,
  fromLessons,
  onLeave,
}: {
  pack: PackShell;
  script: AskedScript;
  /** The topics screen's tile opened it (#1342), not the level check. */
  fromLessons: boolean;
  onLeave: () => void;
}) {
  const language = pack.meta.target;
  const {
    data: { letters, tones, syllables },
  } = useSuspenseQuery(scriptLessonQuery(pack.meta.id));
  const lesson = useScriptLesson(
    letters,
    tones.length > 0,
    syllables,
    language,
  );
  const { state, groups } = lesson;

  useNoHeldEnter();

  return (
    <Screen>
      <ScriptBar
        script={script}
        group={barGroup(state, groups.length)}
        of={groups.length}
        onLeave={onLeave}
      />
      <StepScroll style={styles.main}>
        {(state.step === "meet" || state.step === "drill") &&
          hasChart(letters) && (
            <ChartStrip letters={letters} state={state} language={language} />
          )}
        <ToneSteps lesson={lesson} tones={tones} language={language} />
        {state.step === "meet" && (
          <MeetStep
            key={state.group}
            script={script}
            letters={groups.at(state.group) ?? []}
            language={language}
            canSay={lesson.canSay}
            onSay={lesson.say}
            onPractise={lesson.practise}
          />
        )}
        {state.step === "drill" && (
          <DrillStep
            state={state}
            language={language}
            canSay={lesson.canSay}
            onSay={lesson.say}
            onAnswer={lesson.answer}
          />
        )}
        {state.step === "done" && (
          <DoneStep
            script={script}
            letters={letters}
            tones={tones.length}
            language={language}
            fromLessons={fromLessons}
            onAgain={lesson.again}
            onLeave={onLeave}
          />
        )}
      </StepScroll>
    </Screen>
  );
}

/** TONES and the tone drill, while the lesson is on them (#1053). */
function ToneSteps({
  lesson,
  tones,
  language,
}: {
  lesson: ReturnType<typeof useScriptLesson>;
  tones: ScriptTone[];
  language: LanguageInfo;
}) {
  const { state } = lesson;

  if (state.step === "tones") {
    return (
      <TonesStep
        tones={tones}
        language={language}
        canSay={lesson.canSay}
        onSay={lesson.say}
        onPractise={lesson.practise}
      />
    );
  }

  return state.step === "toneDrill" ? (
    <ToneDrillStep
      state={state}
      tones={tones}
      onSay={lesson.say}
      onAnswer={lesson.answer}
    />
  ) : null;
}

const styles = StyleSheet.create({
  // The steps in the middle of the screen, as the board has them.
  main: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    paddingVertical: 16,
  },
});
