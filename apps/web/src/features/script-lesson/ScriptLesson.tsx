"use client";

import type { AskedScript } from "@fluency-arcade/core/features/level-check/levelCheck";
import {
  barGroup,
  hasChart,
} from "@fluency-arcade/core/features/script/scriptLesson";
import type { ToneSyllable } from "@fluency-arcade/core/features/script/tones";
import type {
  LanguageInfo,
  PackShell,
  ScriptLetter,
  ScriptTone,
} from "@fluency-arcade/core/packs/types";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { PortalRoot } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";

import { ChartStrip } from "./ChartStrip";
import { DoneStep } from "./DoneStep";
import { DrillStep } from "./DrillStep";
import { MeetStep } from "./MeetStep";
import { ScriptBar } from "./ScriptBar";
import type { ScriptLeave } from "./scriptLeave";
import { ToneDrillStep } from "./ToneDrillStep";
import { TonesStep } from "./TonesStep";
import { useScriptLesson } from "./useScriptLesson";

import n from "../../components/nav.module.css";
import styles from "../duel/game.module.css";
import l from "../level-check/level.module.css";
import s from "./script.module.css";

/**
 * The script lesson (#995, round 71 option D): the chart strip over each
 * group's MEET and drill, then the end. A pack with tones opens on them and
 * their drill (Chinese, round 71 option A, #1045), and its characters have
 * no chart strip. `syllables` are what the tone drill plays. `leave` is
 * where BACK, SKIP and PLAY go: where the level check that opened it would
 * have gone.
 */
export function ScriptLesson({
  pack,
  script,
  letters,
  tones,
  syllables,
  leave,
}: {
  pack: PackShell;
  script: AskedScript;
  letters: ScriptLetter[];
  tones: ScriptTone[];
  syllables: ToneSyllable[];
  leave: ScriptLeave;
}) {
  const language = pack.meta.target;
  const lesson = useScriptLesson(
    letters,
    tones.length > 0,
    syllables,
    language.code,
  );
  const { state, groups } = lesson;

  return (
    <PortalRoot
      className={`${styles.page} ${n.menuScale}`}
      style={packVars(pack)}
    >
      <div className={`${n.screen} ${l.frame}`}>
        <ScriptBar
          script={script}
          group={barGroup(state, groups.length)}
          of={groups.length}
          leave={leave}
        />
        <main className={s.main}>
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
              leave={leave}
              onAgain={lesson.again}
            />
          )}
        </main>
      </div>
    </PortalRoot>
  );
}

/** TONES and the tone drill, while the lesson is on them (#1045). */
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
