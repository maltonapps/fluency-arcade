import { loadMadeUp } from "@fluency-arcade/core/packs/index";
import type { Metadata } from "next";
import { Suspense } from "react";

import { Brand } from "@/components/Brand";
import { CourseScreen } from "@/components/CourseScreen";
import { HubFallback } from "@/components/ScreenFallbacks";
import { siteCopy } from "@/config/site";
import { HubScreen } from "@/features/hub/Hub";
import { loadHub } from "@/features/hub/server/data/hub";
import { LanguageStepScreen } from "@/features/language/LanguageStepScreen";
import {
  currentUtcDay,
  hasDailySet,
  readChosenPack,
} from "@/features/language/server/chosenPack";
import { LegalLinks } from "@/features/legal/LegalLinks";
import { LevelCheck } from "@/features/level-check/LevelCheck";
import { levelCheckDue } from "@/features/level-check/server/data/levelCheck";
import { loadScreen } from "@/server/data/screen";

import { indexedMetadata } from "@fluency-arcade/web-ui/lib/seo.ts";

export async function generateMetadata(): Promise<Metadata> {
  const copy = await siteCopy();

  return indexedMetadata(copy, "/", copy.homeTitle);
}

/**
 * The shell is static; the screen streams in once the chosen pack and the
 * account are read (ADR 0011), the hub's cards with their account lines.
 */
export default function Home() {
  return (
    <Suspense fallback={<HubFallback />}>
      <Entry />
    </Suspense>
  );
}

/**
 * `/`: the language step until a language is chosen in this browser, then
 * the hub, or the level check first for a new account (#769).
 */
async function Entry() {
  const packId = await readChosenPack();

  if (packId == null) {
    return <LanguageStepScreen packId={null} />;
  }

  // The made-up words load with the rest: none for most packs, and a
  // module already loaded once the check has been seen.
  const [screen, hub, hasDaily, levelCheck, madeUp] = await Promise.all([
    loadScreen(),
    loadHub(),
    readHasDaily(packId),
    levelCheckDue(packId),
    loadMadeUp(packId),
  ]);

  if (levelCheck) {
    return (
      <CourseScreen screen={screen}>
        <LevelCheck packId={packId} madeUp={madeUp} place="first" />
      </CourseScreen>
    );
  }

  return (
    <CourseScreen screen={screen}>
      <HubScreen
        hasDaily={hasDaily}
        hub={hub}
        brand={<Brand place="topBar" />}
        legalLinks={<LegalLinks />}
      />
    </CourseScreen>
  );
}

async function readHasDaily(packId: string) {
  return hasDailySet(packId, await currentUtcDay());
}
