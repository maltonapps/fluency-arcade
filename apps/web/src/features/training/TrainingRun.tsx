"use client";

import {
  setsLeft,
  type Training,
} from "@fluency-arcade/core/features/training/training";
import { rightAtLastWords } from "@fluency-arcade/core/features/training/trainingCards";
import { useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  use,
  useLayoutEffect,
  useState,
  useTransition,
} from "react";

import { useWordLevel } from "@/features/arcade/arcadeBook";
import { duelsSent } from "@/features/duel/history";
import { useChosenPack } from "@/features/language/ChosenPack";
import { usePackContent } from "@/features/language/usePackContent";
import { useViewportHeight, viewportVars } from "@/lib/useViewportHeight";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { PortalRoot } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";

import { startTraining } from "./server/trainingStart";
import type { FinishedTraining } from "./TrainingEnd";
import { TrainingGame } from "./TrainingGame";

import styles from "../duel/game.module.css";

/** What the training's screen reads of the run around it. */
type TrainingRunValue = {
  /** The training once its last set is finished here; null before that. */
  finished: FinishedTraining | null;
  start: () => void;
  /** START was pressed and the training hasn't opened yet. */
  starting: boolean;
  /** The last START didn't get through. */
  failed: boolean;
};

const TrainingRunContext = createContext<TrainingRunValue | null>(null);

/** The training around this part. Only under a `TrainingRun`. */
export function useTrainingRun(): TrainingRunValue {
  const value = use(TrainingRunContext);

  if (!value) {
    throw new Error("useTrainingRun needs a TrainingRun");
  }

  return value;
}

/** `startTraining`, or undefined when it didn't get through (offline): here, as the React Compiler skips a hook with conditionals inside a try block. */
async function startOrOffline(input: Parameters<typeof startTraining>[0]) {
  try {
    return await startTraining(input);
  } catch {
    return undefined;
  }
}

/**
 * Plays a training from START to its last set, one set after another with no
 * menu between them; before and after, `children` is its screen, which reads
 * the run with `useTrainingRun`.
 */
export function TrainingRun({ children }: { children: ReactNode }) {
  const router = useRouter();
  const shell = useChosenPack();
  const pack = usePackContent(shell.meta.id);
  const level = useWordLevel();
  const [run, setRun] = useState<Training | null>(null);
  const [failed, setFailed] = useState(false);
  const [dealing, startDeal] = useTransition();
  const next = run && setsLeft(run.sets).at(0);

  // The router keeps a screen it leaves: coming back opens on the start screen.
  useLayoutEffect(
    () => () => {
      setRun(null);
    },
    [],
  );

  const start = () => {
    startDeal(async () => {
      const dealt = await startOrOffline({ packId: shell.meta.id, level });

      setFailed(dealt === undefined);

      if (dealt) {
        setRun(dealt);
      } else if (dealt === null) {
        // It can't be played after all (signed out, or the free one is used up): the screen as it now is.
        router.refresh();
      }
    });
  };

  // The hub reads the training on the server: once a set's answers are in, it shows them.
  const backToHub = async () => {
    await duelsSent();
    router.push("/");
  };

  if (run && next && pack) {
    const place = run.sets.indexOf(next);

    return (
      <TrainingPage>
        <TrainingGame
          key={place}
          pack={pack}
          day={run.day}
          place={place}
          set={next}
          onDone={(right) => {
            setRun({ ...run, sets: run.sets.with(place, { ...next, right }) });
          }}
          onLeave={() => void backToHub()}
        />
      </TrainingPage>
    );
  }

  return (
    <TrainingRunContext
      value={{
        finished:
          run && !next && pack
            ? {
                sets: run.sets,
                atLast: rightAtLastWords(pack, run.sets),
              }
            : null,
        start,
        starting: dealing || run != null,
        failed,
      }}
    >
      {children}
    </TrainingRunContext>
  );
}

/** A duel's page, in the pack's fonts and no taller than what shows over a phone's keyboard. */
function TrainingPage({ children }: { children: ReactNode }) {
  const shell = useChosenPack();
  const visible = useViewportHeight();

  return (
    <PortalRoot
      className={styles.page}
      style={{ ...packVars(shell), ...viewportVars(visible) }}
    >
      {children}
    </PortalRoot>
  );
}
