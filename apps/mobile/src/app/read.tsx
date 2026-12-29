import { askedScript } from "@fluency-arcade/core/features/level-check/levelCheck";
import { FROM_LESSONS } from "@fluency-arcade/core/features/script/scriptLesson";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Suspense } from "react";

import { Screen } from "@/components/Screen";
import { opensScriptLesson } from "@/features/script/lessonPacks";
import { ScriptLesson } from "@/features/script/ScriptLesson";
import { useSettings } from "@/features/settings/SettingsProvider";
import { goBack } from "@/lib/goBack";
import { useInFlight } from "@/lib/useInFlight";
import { WideScreen } from "@/lib/WideScreen";

/**
 * The script lesson (#1046), opened by NOT YET on the level check, on the
 * first screen (the hub is under it) or a retake (the ARCADE list is), or by
 * the topics screen's first tile (`?from=lessons`, #1342). BACK,
 * SKIP and PLAY go back there once, as the swipe back does. A pack with no
 * lesson goes to the first screen.
 */
export default function ReadPage() {
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const fromLessons = from === FROM_LESSONS;
  // Once per press: a double tap's second SKIP would go back a screen further.
  const leaving = useInFlight<"leave">();
  const { packId } = useSettings();
  const pack = packId == null ? null : getPackShell(packId);
  const script = pack && askedScript(pack);

  if (pack == null || script == null || !opensScriptLesson(pack)) {
    return <Redirect href="/" />;
  }

  return (
    <WideScreen frame="menu">
      <Suspense fallback={<Screen>{null}</Screen>}>
        <ScriptLesson
          pack={pack}
          script={script}
          fromLessons={fromLessons}
          onLeave={() => {
            if (leaving.start("leave")) {
              goBack(router, fromLessons ? "/study/lessons" : "/");
            }
          }}
        />
      </Suspense>
    </WideScreen>
  );
}
