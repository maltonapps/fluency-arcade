import {
  rightAtLast,
  setsLeft,
  trainingDone,
  trainingMinutes,
  type TrainingSet,
} from "@fluency-arcade/core/features/training/training";
import {
  trainingCard,
  trainingWords,
} from "@fluency-arcade/core/features/training/trainingCards";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { CourseScreen } from "@/components/CourseScreen";
import { AreaFallback } from "@/components/ScreenFallbacks";
import { AreaScreen } from "@/features/hub/AreaScreen";
import { shownPackId } from "@/features/language/packCookie";
import { premiumOnSale } from "@/features/premium/server/data/premium";
import { trainingDeps } from "@/features/training/server/data/training";
import { trainingOf } from "@/features/training/server/trainingOf";
import { TrainingBoard } from "@/features/training/TrainingBoard";
import { TrainingRun } from "@/features/training/TrainingRun";
import { TrainingSkeleton } from "@/features/training/TrainingSkeleton";
import { loadScreen } from "@/server/data/screen";

/** What it shows is the account's own, so it is not indexed. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("training");

  return { title: t("pageTitle"), robots: { index: false } };
}

/**
 * Daily training (#1436, round 80): today's sets, played one after another.
 * Not found while premium isn't on sale (ADR 0040), which the static shell
 * already knows; the account's sets stream in (ADR 0018).
 */
export default function TrainingPage() {
  if (!premiumOnSale()) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <AreaFallback screen="training">
          <TrainingSkeleton />
        </AreaFallback>
      }
    >
      <TodaysTraining />
    </Suspense>
  );
}

/** The account's training today; a guest, who has none, goes back to the hub. */
async function TodaysTraining() {
  const screen = await loadScreen();

  // Premium and the day are read by the clock, so it waits for a real visit: a prefetch stops at the skeleton.
  await connection();

  // A build made elsewhere and served as the live site has the shell of where it was built.
  if (!premiumOnSale()) {
    notFound();
  }

  if (!screen.account.user) {
    redirect("/");
  }

  const packId = shownPackId(screen.packId);
  const [pack, { open, sets, newWords }] = await Promise.all([
    loadPack(packId),
    trainingOf(trainingDeps, screen.account.user.id, packId, new Date()),
  ]);
  const deal = (dealt: TrainingSet[]) => {
    const left = setsLeft(dealt);

    return {
      cards: left.map((set) => trainingCard(pack, set)),
      minutes: trainingMinutes(left),
    };
  };

  return (
    <CourseScreen screen={screen}>
      <TrainingRun>
        <AreaScreen screen="training">
          <TrainingBoard
            open={open}
            finished={
              trainingDone(sets)
                ? { sets, words: trainingWords(pack, rightAtLast(sets)) }
                : null
            }
            deal={deal(sets)}
            newWords={
              newWords && {
                1: deal(newWords[1]),
                2: deal(newWords[2]),
                3: deal(newWords[3]),
              }
            }
          />
        </AreaScreen>
      </TrainingRun>
    </CourseScreen>
  );
}
