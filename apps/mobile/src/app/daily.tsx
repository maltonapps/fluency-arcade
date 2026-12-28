import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import { dailyItems } from "@fluency-arcade/core/features/daily/dailySet";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { Redirect, useRouter } from "expo-router";
import { Suspense, use, useState } from "react";

import { useArrivalRead } from "@/features/account/useArrivalRead";
import { DailyWaiting } from "@/features/daily/DailyFrame";
import { DailyLearn } from "@/features/daily/DailyLearn";
import { DailyQuiz } from "@/features/daily/DailyQuiz";
import { dailyQuery } from "@/features/daily/dailyStatus";
import { dailyStep } from "@/features/daily/dailySteps";
import { useSettings } from "@/features/settings/SettingsProvider";
import { goBack } from "@/lib/goBack";

/** The daily challenge in the chosen language. */
export default function Daily() {
  const router = useRouter();
  const { packId } = useSettings();
  const back = () => goBack(router, "/");

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return (
    <Suspense fallback={<DailyWaiting onBack={back} />}>
      <DailyGate packId={packId} onBack={back} />
    </Suspense>
  );
}

/**
 * Waits for the pack's words and the account's daily status, read on
 * arrival (`useArrivalRead`). BACK works while it waits.
 */
function DailyGate({ packId, onBack }: { packId: string; onBack: () => void }) {
  const pack = use(loadPack(packId));
  const { data, failed } = useArrivalRead(dailyQuery(packId));

  if (failed) {
    // Offline: no day to play, so back to the hub.
    return <Redirect href="/" />;
  }

  if (!data) {
    return <DailyWaiting onBack={onBack} />;
  }

  return <DailyRun pack={pack} arrival={data.status} onBack={onBack} />;
}

/**
 * Only an account that hasn't completed today's challenge comes in; a
 * finished one, or a pack with no set today, goes back to the hub. It opens
 * on the learn screen, TODAY'S 5, and START QUIZ starts the quiz. The gate
 * is for arriving: once the run's own recording has the status read again,
 * the finished run stays on DAILY DONE.
 */
function DailyRun({
  pack,
  arrival,
  onBack,
}: {
  pack: LanguagePack;
  arrival: DailyStatus;
  onBack: () => void;
}) {
  const router = useRouter();
  // The status as it stood on arrival, whatever is read after.
  const [status] = useState(arrival);
  const [started, setStarted] = useState(false);
  const items = dailyItems(pack, status.day);

  switch (dailyStep(status, items.length, started)) {
    case "hub":
      return <Redirect href="/" />;
    case "learn":
      return (
        <DailyLearn
          pack={pack}
          items={items}
          streak={status.streak}
          onBack={onBack}
          onStart={() => setStarted(true)}
        />
      );
    case "quiz":
      return (
        <DailyQuiz
          pack={pack}
          day={status.day}
          onBack={onBack}
          onDone={() => router.dismissTo("/")}
        />
      );
  }
}
