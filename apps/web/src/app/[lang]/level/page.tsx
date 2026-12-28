import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
import {
  getPackShell,
  hasMadeUp,
  loadMadeUp,
} from "@fluency-arcade/core/packs/index";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";

import { CourseScreen } from "@/components/CourseScreen";
import { readChosenPack } from "@/features/language/server/chosenPack";
import { LevelCheck } from "@/features/level-check/LevelCheck";
import { LevelSkeleton } from "@/features/level-check/LevelSkeleton";
import { loadScreen } from "@/server/data/screen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return { title: t("levelCheck.pageTitle"), robots: { index: false } };
}

/**
 * The shell is static; the check streams in once the chosen pack and the
 * account are read (ADR 0011). The pack's cookie is read first, so the
 * skeleton shows that pack's first step (CAN YOU READ …? on Korean, #790)
 * while the account and the words load.
 */
export default function LevelPage() {
  return (
    <Suspense fallback={<LevelSkeleton pack={null} />}>
      <PackHole />
    </Suspense>
  );
}

/** Reads the chosen pack, so the check's own skeleton shows that pack's first step while the account and the words load. */
async function PackHole() {
  const pack = getPackShell(shownPackId(await readChosenPack()));

  return (
    <Suspense fallback={<LevelSkeleton pack={pack} />}>
      <Retake />
    </Suspense>
  );
}

/**
 * FIND MY LEVEL's retake of the level check (#769), with BACK in place of
 * SKIP: accounts only, on a pack with made-up words; anyone else goes to
 * the ARCADE page.
 */
async function Retake() {
  const screen = await loadScreen();
  const packId = shownPackId(screen.packId);

  if (!screen.account.user || !hasMadeUp(packId)) {
    redirect("/arcade");
  }

  return (
    <CourseScreen screen={screen}>
      <LevelCheck
        packId={packId}
        madeUp={await loadMadeUp(packId)}
        place="retake"
      />
    </CourseScreen>
  );
}
