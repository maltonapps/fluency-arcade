import { hasMadeUp } from "@fluency-arcade/core/packs/index";
import { Redirect, useRouter } from "expo-router";
import { Suspense } from "react";

import { Screen } from "@/components/Screen";
import { LevelCheck } from "@/features/level-check/LevelCheck";
import { useSettings } from "@/features/settings/SettingsProvider";
import { WideScreen } from "@/lib/WideScreen";

/**
 * The level check taken again, from FIND MY LEVEL in a game's HOW TO PLAY
 * (#792): BACK in place of SKIP, and both BACK and the end go to the
 * ARCADE list.
 */
export default function LevelPage() {
  const router = useRouter();
  const { packId } = useSettings();

  // No language, or one with no made-up words to check with: the first screen.
  if (packId == null || !hasMadeUp(packId)) {
    return <Redirect href="/" />;
  }

  return (
    <WideScreen frame="menu">
      <Suspense fallback={<Screen>{null}</Screen>}>
        <LevelCheck
          packId={packId}
          place="retake"
          onDone={() => router.dismissTo("/arcade")}
        />
      </Suspense>
    </WideScreen>
  );
}
