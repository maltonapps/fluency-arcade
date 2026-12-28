import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import { dailyItems } from "@fluency-arcade/core/features/daily/dailySet";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect, useRouter } from "expo-router";
import { Suspense, use, useEffect, useState } from "react";

import { readAfresh } from "@/features/account/readLimit";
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
 * arrival: a status kept from before may be out of date (a daily finished on
 * the web). BACK works while it waits; when its own read fails, or takes too
 * long (`readSignal`), it goes back to the hub, which goes on trying.
 */
function DailyGate({ packId, onBack }: { packId: string; onBack: () => void }) {
  const pack = use(loadPack(packId));
  const queryClient = useQueryClient();
  const { data, failureCount, isPaused, isFetchedAfterMount, refetch } =
    useQuery({
      ...dailyQuery(packId),
      // It asks for itself, below.
      refetchOnMount: false,
    });
  // Until then the failures are another screen's: the hub's read may be failing.
  const [asked, setAsked] = useState(false);

  useEffect(() => {
    const ask = async () => {
      await readAfresh(queryClient, dailyQuery(packId).queryKey, refetch);
      setAsked(true);
    };

    void ask();
  }, [queryClient, packId, refetch]);

  if (!data || !isFetchedAfterMount) {
    // Offline: no day to play, so back to the hub.
    return asked && (failureCount > 0 || isPaused) ? (
      <Redirect href="/" />
    ) : (
      <DailyWaiting onBack={onBack} />
    );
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
