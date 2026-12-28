"use client";

import { askedScript } from "@fluency-arcade/core/features/level-check/levelCheck";
import {
  getPackShell,
  hasScriptLesson,
  loadPack,
} from "@fluency-arcade/core/packs/index";
import { useTranslations } from "next-intl";
import { use } from "react";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { PortalRoot } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";

import { BandStep } from "./BandStep";
import { LevelBar } from "./LevelBar";
import { QuickStep } from "./QuickStep";
import { ResultStep } from "./ResultStep";
import { ScriptStep } from "./ScriptStep";
import { TopicCheck } from "./TopicCheck";
import { useLevelCheck } from "./useLevelCheck";
import { WhereStep } from "./WhereStep";

import n from "../../components/nav.module.css";
import styles from "../duel/game.module.css";
import l from "./level.module.css";

/** Where the check is taken: `/`'s first visit (SKIP), or a retake from a game (BACK goes to the ARCADE page). */
export type LevelPlace = "first" | "retake";

/**
 * The level check (#769, boards Lv59BDesk and Lv59BPhone): CAN YOU READ …?
 * on a pack not written in latin letters (#790), WHERE ARE YOU?, the word
 * bands, the quick check and the result, which sets this browser's shared difficulty and word level (#1247) and starts the game over nudges, then TOPICS YOU KNOW? on a pack that offers topics (#996). SKIP or the end
 * set its cookie and open the hub, or the ARCADE page after a retake.
 * Suspends until the pack's words have loaded; `madeUp` is the pack's
 * made-up words, read on the server.
 */
export function LevelCheck({
  packId,
  madeUp,
  place,
}: {
  packId: string;
  madeUp: string[];
  place: LevelPlace;
}) {
  // One promise per pack (`loadPack` shares it), so `use` waits once.
  const t = useTranslations();

  const pack = use(loadPack(packId));
  const script = askedScript(pack);
  const check = useLevelCheck({ pack, madeUp }, place, hasScriptLesson(packId));
  const { state, dispatch, leaving } = check;

  return (
    <PortalRoot
      className={`${styles.page} ${n.menuScale}`}
      style={packVars(getPackShell(packId))}
    >
      <div className={`${n.screen} ${l.frame}`}>
        <LevelBar
          step={state.step}
          scriptAsked={script !== null}
          topicsFollow={check.topicsFollow}
          place={place}
          onSkip={() => check.finish(null)}
        />
        <main className={l.main}>
          {state.step === "script" && script && (
            <ScriptStep
              pack={pack}
              script={script}
              busy={leaving}
              onContinue={check.readScript}
            />
          )}
          {state.step === "where" && (
            <WhereStep pack={pack} busy={leaving} onContinue={check.begin} />
          )}
          {state.step === "band" && (
            <BandStep
              key={state.band}
              pack={pack}
              name={t(`levelCheck.bands.${state.band}`)}
              wordsLabel={t("levelCheck.bandWords", { n: state.band })}
              tiles={state.tiles}
              tapped={state.tapped}
              onToggle={(id) => dispatch({ type: "toggle", id })}
              onNext={() => dispatch({ type: "next" })}
            />
          )}
          {state.step === "quick" && (
            <QuickStep
              pack={pack}
              state={state}
              onAnswer={(option) => dispatch({ type: "answer", option })}
            />
          )}
          {state.step === "result" && (
            <ResultStep
              state={state}
              busy={leaving}
              topicsFollow={check.topicsFollow}
              onStart={check.start}
            />
          )}
          {state.step === "topics" && (
            <TopicCheck
              deck={{ pack, madeUp: state.madeUpLeft }}
              difficulty={state.difficulty}
              busy={leaving}
              onLeave={check.leave}
            />
          )}
        </main>
      </div>
    </PortalRoot>
  );
}
