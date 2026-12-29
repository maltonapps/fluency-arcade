import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import { dailyItems } from "@fluency-arcade/core/features/daily/dailySet";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { Suspense, use, useState } from "react";

import { useArrivalRead } from "@/features/account/useArrivalRead";
import { DailyWaiting } from "@/features/daily/DailyFrame";
import { DailyLearn } from "@/features/daily/DailyLearn";
import { DailyQuiz } from "@/features/daily/DailyQuiz";
import { dailyQuery } from "@/features/daily/dailyStatus";
import { dailyStep } from "@/features/daily/dailySteps";
import { leaveQuiz, openQuiz } from "@/features/daily/quizRoute";
import { useSettings } from "@/features/settings/SettingsProvider";
import { goBack } from "@/lib/goBack";
import { WideScreen } from "@/lib/WideScreen";

type Params = { quiz?: string };

/**
 * The daily challenge in the chosen language: the learn screen, then its quiz
 * (`quiz`, which START QUIZ adds, so a browser's reload stays on the quiz, as
 * on the website). In a browser both are laid out for a desktop: the learn
 * screen as a menu page, the quiz as a duel.
 */
export default function Daily() {
  const router = useRouter();
  const { packId } = useSettings();
  const quiz = useLocalSearchParams<Params>().quiz !== undefined;
  const back = () => {
    if (quiz) {
      leaveQuiz(router);
    } else {
      goBack(router, "/");
    }
  };

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  return (
    <WideScreen frame={quiz ? "duel" : "menu"}>
      <Suspense fallback={<DailyWaiting quiz={quiz} onBack={back} />}>
        <DailyGate packId={packId} quiz={quiz} onBack={back} />
      </Suspense>
    </WideScreen>
  );
}

/**
 * Waits for the pack's words and the account's daily status, read on
 * arrival (`useArrivalRead`). BACK works while it waits.
 */
function DailyGate({
  packId,
  quiz,
  onBack,
}: {
  packId: string;
  quiz: boolean;
  onBack: () => void;
}) {
  const pack = use(loadPack(packId));
  const { data, failed } = useArrivalRead(dailyQuery(packId));

  if (failed) {
    // Offline: no day to play, so back to the hub.
    return <Redirect href="/" />;
  }

  if (!data) {
    return <DailyWaiting quiz={quiz} onBack={onBack} />;
  }

  return (
    <DailyRun pack={pack} arrival={data.status} quiz={quiz} onBack={onBack} />
  );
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
  quiz,
  onBack,
}: {
  pack: LanguagePack;
  arrival: DailyStatus;
  quiz: boolean;
  onBack: () => void;
}) {
  const router = useRouter();
  // The status as it stood on arrival, whatever is read after.
  const [status] = useState(arrival);
  const items = dailyItems(pack, status.day);

  switch (dailyStep(status, items.length, quiz)) {
    case "hub":
      return <Redirect href="/" />;
    case "learn":
      return (
        <DailyLearn
          pack={pack}
          items={items}
          day={status.day}
          streak={status.streak}
          onBack={onBack}
          onStart={() => openQuiz(router)}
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
