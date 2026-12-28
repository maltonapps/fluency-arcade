import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
import { trainingDeps } from "@fluency-arcade/server/features/training/data/training";
import { trainingLockedOf } from "@fluency-arcade/server/features/training/trainingOf";
import { connection } from "next/server";
import { Suspense } from "react";

import { readChosenPack } from "@/features/language/server/chosenPack";
import { getCurrentUser } from "@/server/data/user";

import { CardChevron } from "../hub/HubCard";
import { TrainingLock } from "./TrainingLock";

import "server-only";

/** The mark at the end of an account's TRAINING card: its chevron, or the padlock when GET PREMIUM stands in START's place. Premium is never cached, so it streams in after the card (ADR 0040). */
export function TrainingMark() {
  return (
    <Suspense>
      <Mark />
    </Suspense>
  );
}

async function Mark() {
  const [chosen, user] = await Promise.all([
    readChosenPack(),
    getCurrentUser(),
  ]);

  await connection();

  const locked =
    user &&
    (await trainingLockedOf(
      trainingDeps,
      user.id,
      shownPackId(chosen),
      new Date(),
    ));

  return locked ? <TrainingLock /> : <CardChevron />;
}
