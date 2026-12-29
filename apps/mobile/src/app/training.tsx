import { loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { Redirect, Stack, useRouter } from "expo-router";
import { Suspense, use } from "react";

import { useArrivalRead } from "@/features/account/useArrivalRead";
import { useSettings } from "@/features/settings/SettingsProvider";
import { TrainingEnd } from "@/features/training/TrainingEnd";
import { TrainingGame } from "@/features/training/TrainingGame";
import { trainingQuery } from "@/features/training/trainingQueries";
import {
  TrainingScreen,
  TrainingWaiting,
} from "@/features/training/TrainingScreen";
import { TrainingStart } from "@/features/training/TrainingStart";
import {
  type AppTrainingView,
  trainingStep,
} from "@/features/training/trainingSteps";
import { useTrainingRun } from "@/features/training/useTrainingRun";
import { useWide, WideScreen } from "@/lib/WideScreen";

/** Daily training in the chosen language (#1463, round 80; the web's `/training`). In a browser it is laid out for a desktop: a menu page around its sets, each a duel. */
export default function Training() {
  const { packId } = useSettings();

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return (
    <WideScreen frame="menu">
      <Suspense fallback={<TrainingWaiting />}>
        <TrainingGate packId={packId} />
      </Suspense>
    </WideScreen>
  );
}

/** Waits for the pack's words and the account's training, read on arrival (`useArrivalRead`): back to the hub offline, or while premium isn't on sale. */
function TrainingGate({ packId }: { packId: string }) {
  const pack = use(loadPack(packId));
  const { data, failed } = useArrivalRead(trainingQuery(packId));

  if (failed) {
    return <Redirect href="/" />;
  }

  return data ? <TrainingRun pack={pack} view={data} /> : <TrainingWaiting />;
}

/** The start screen, the sets one after another with no menu between them, and the end. The swipe back is off while a set is played, as in every game. BACK from a set opens the start screen on a phone, and the hub on a desktop, as on the website. */
function TrainingRun({
  pack,
  view,
}: {
  pack: LanguagePack;
  view: AppTrainingView;
}) {
  const router = useRouter();
  const wide = useWide() !== null;
  const { run, wordLevel, busy, failed, start, finish, leave } = useTrainingRun(
    pack.meta.id,
  );
  const step = trainingStep(view, run, wordLevel);
  const toHub = () => router.dismissTo("/");

  if (step.step === "set") {
    const { day, set } = step;

    return (
      <WideScreen frame="duel">
        <Stack.Screen options={{ gestureEnabled: false }} />
        <TrainingGame
          key={set.place}
          pack={pack}
          day={day}
          set={set}
          onDone={(right) => finish(set.place, right)}
          onLeave={() => {
            leave();

            if (wide) {
              toHub();
            }
          }}
        />
      </WideScreen>
    );
  }

  return (
    <TrainingScreen>
      <Stack.Screen options={{ gestureEnabled: true }} />
      {step.step === "end" ? (
        <TrainingEnd pack={pack} sets={step.sets} onMenu={toHub} />
      ) : (
        <TrainingStart
          pack={pack}
          open={step.open}
          sets={step.sets}
          busy={busy}
          failed={failed}
          onStart={start}
        />
      )}
    </TrainingScreen>
  );
}
