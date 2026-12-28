"use client";

import type { ComponentProps } from "react";

import { type FinishedTraining, TrainingEnd } from "./TrainingEnd";
import { useTrainingRun } from "./TrainingRun";
import { TrainingStart } from "./TrainingStart";

/** The training's screen around its sets: its end once today's is finished, now or before, else its start. */
export function TrainingBoard({
  finished,
  ...start
}: ComponentProps<typeof TrainingStart> & {
  finished: FinishedTraining | null;
}) {
  const run = useTrainingRun();
  const end = run.finished ?? finished;

  return end ? <TrainingEnd {...end} /> : <TrainingStart {...start} />;
}
