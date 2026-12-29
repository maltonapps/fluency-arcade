import { RED_PEN_ID } from "@fluency-arcade/core/config/game";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { useQuery } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { Suspense, use } from "react";

import { Screen } from "@/components/Screen";
import { useArcadeBook } from "@/features/arcade/arcadeBook";
import { bestQuery } from "@/features/duel/bestScore";
import { StartHeld } from "@/features/duel/StartButton";
import { RedPenScreen } from "@/features/red-pen/RedPenScreen";
import { useSettings } from "@/features/settings/SettingsProvider";
import { goBack } from "@/lib/goBack";
import { WideScreen } from "@/lib/WideScreen";

/** A Red pen run (#1453) in the chosen language, at its own difficulty, from the arcade's word mix (#1247). */
export default function RedPenPage() {
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return (
    <WideScreen>
      <Suspense fallback={<Screen game>{null}</Screen>}>
        <RedPenRun packId={packId} />
      </Suspense>
    </WideScreen>
  );
}

/**
 * The run, once the pack's sentences have arrived. Its ready screen shows at
 * once, with START held while the Wordbook is read; BEST comes in when it is
 * read (#1425).
 */
function RedPenRun({ packId }: { packId: string }) {
  const router = useRouter();
  const { difficultyFor } = useSettings();
  const pack = use(loadPack(packId));
  const book = useArcadeBook(packId);
  const { data: best = null } = useQuery(bestQuery(packId, RED_PEN_ID));

  return (
    <StartHeld value={book.waiting}>
      <RedPenScreen
        pack={pack}
        difficulty={difficultyFor(RED_PEN_ID)}
        book={book.arcade}
        best={best}
        onBack={() => goBack(router, "/arcade")}
      />
    </StartHeld>
  );
}
