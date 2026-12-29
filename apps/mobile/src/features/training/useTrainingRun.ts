import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { readerOf } from "@/features/account/accountReads";
import { useSettings } from "@/features/settings/SettingsProvider";
import { useInFlight } from "@/lib/useInFlight";

import { startTraining, trainingKey, trainingQuery } from "./trainingQueries";
import { type AppTraining, leftView, withResult } from "./trainingSteps";

/**
 * Playing a pack's training: START deals it (`busy` meanwhile, `failed` when
 * it didn't get through), each set's result moves it on (`finish`), and
 * BACK leaves it for its start screen (`leave`), which goes on with the sets
 * not finished.
 */
export function useTrainingRun(packId: string) {
  const queryClient = useQueryClient();
  const { wordLevel } = useSettings();
  const [run, setRun] = useState<AppTraining | null>(null);
  const inFlight = useInFlight<true>();
  const dealing = useMutation({
    mutationFn: () => startTraining(packId, wordLevel, readerOf(queryClient)),
    // With no connection it fails at once, not once there is one.
    networkMode: "always",
  });

  const start = () => {
    if (!inFlight.start(true)) {
      return;
    }

    // The call's own callbacks: TanStack drops them once the screen is left.
    dealing.mutate(undefined, {
      onSuccess: (dealt) => {
        if (dealt) {
          setRun(dealt);
        } else {
          // It can't be played after all: the screen and the hub's card as they now are.
          void queryClient.invalidateQueries({ queryKey: trainingKey(packId) });
        }
      },
      onSettled: inFlight.stop,
    });
  };

  return {
    run,
    wordLevel,
    busy: inFlight.busy !== null,
    failed: dealing.isError,
    start,
    finish: (place: number, right: string[]) =>
      setRun((r) => r && withResult(r, place, right)),
    leave: () => {
      if (run) {
        queryClient.setQueryData(trainingQuery(packId).queryKey, leftView(run));
      }

      setRun(null);
    },
  };
}
