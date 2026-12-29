import { clockAhead } from "@fluency-arcade/core/features/daily/daily";
import type { TrainingToday } from "@fluency-arcade/core/features/training/training";
import {
  trainingFromJson,
  trainingTodayFromJson,
  trainingViewFromJson,
} from "@fluency-arcade/core/features/training/trainingJson";
import type { WordLevel } from "@fluency-arcade/core/game/types";
import {
  trainingAddress,
  trainingTodayAddress,
} from "@fluency-arcade/core/lib/apiAddresses";
import { queryOptions } from "@tanstack/react-query";

import { api, ApiError, saveAs } from "@/features/account/api";
import { readSignal } from "@/features/account/readLimit";

import type { AppTraining, AppTrainingView } from "./trainingSteps";

/** Both reads of the account's training in a pack, for the ones to read again once a set is saved. */
export const trainingKey = (packId: string) => ["training", packId];

/** Today's training for the hub's card, with how far the server's clock was ahead of the device's (ms): the day changes by the server's. */
export const trainingTodayQuery = (packId: string) =>
  queryOptions({
    queryKey: [...trainingKey(packId), "today"],
    queryFn: async (): Promise<{ status: TrainingToday; ahead: number }> => {
      const response = await api(trainingTodayAddress(packId));
      const status = trainingTodayFromJson(await response.json());

      if (!status) {
        throw new Error("Not today's training");
      }

      return {
        status,
        ahead: clockAhead(response.headers.get("Date"), Date.now()),
      };
    },
  });

/**
 * Today's training for its start screen: the sets as kept, on the phone or
 * the website, or as START would deal them. The screen waits for it, so it
 * has a time limit (`readSignal`).
 */
export const trainingQuery = (packId: string) =>
  queryOptions({
    queryKey: [...trainingKey(packId), "sets"],
    queryFn: async (context): Promise<AppTrainingView> => {
      const response = await api(trainingAddress(packId), {
        signal: readSignal(context),
      });
      const view = trainingViewFromJson(await response.json());

      if (!view) {
        throw new Error("Not a training");
      }

      return view;
    },
  });

/**
 * START: today's training, dealt by the server or as it was started before.
 * Null when it can't be played after all (the free one was used up
 * elsewhere). Rejects when offline, or when `player`, who pressed it, is no
 * longer the account signed in.
 */
export async function startTraining(
  packId: string,
  level: WordLevel,
  player: string | undefined,
): Promise<AppTraining | null> {
  try {
    const response = await saveAs(player, trainingAddress(packId), {
      method: "POST",
      body: JSON.stringify({ level }),
    });
    const training = trainingFromJson(await response.json());

    if (!training) {
      throw new Error("Not a training");
    }

    return training;
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      return null;
    }

    throw error;
  }
}
