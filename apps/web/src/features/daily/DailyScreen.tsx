"use client";

import { DAILY_OPTS } from "@fluency-arcade/core/features/daily/dailySet";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { useAccount } from "@/features/account/useAccount";
import { duelsSent } from "@/features/duel/history";
import { usePackContent } from "@/features/language/usePackContent";
import { useViewportHeight, viewportVars } from "@/lib/useViewportHeight";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { PortalRoot } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";

import { Duel } from "../duel/Duel";
import { useChosenPack } from "../language/ChosenPack";
import { dailyQuiz } from "./DailyQuiz";
import { DailySkeleton } from "./DailySkeleton";

import styles from "../duel/game.module.css";

/**
 * `/daily/quiz`: the daily challenge's quiz, a solo duel over the day's
 * set, each item's meaning picked from four.
 * `day` is the server's UTC day, read on arrival: the server sent away a
 * guest or a finished account, and lets a run that finishes here stay on its
 * game over. Until the pack's words arrive it shows the page's skeleton: the
 * duel's first round is drawn at random, so it can't be rendered on the
 * server and hydrated, and the skeleton stands in for it instead of
 * suspending.
 */
export function DailyScreen({ day }: { day: string }) {
  const t = useTranslations();
  const router = useRouter();
  const shell = useChosenPack();
  const pack = usePackContent(shell.meta.id);
  const account = useAccount();
  const visible = useViewportHeight();
  const run = { day };
  // The hub reads the streak on the server: once the run is in, it shows it done.
  const backToHub = async () => {
    await duelsSent();
    router.push("/");
  };

  return (
    <PortalRoot
      className={styles.page}
      style={{ ...packVars(shell), ...viewportVars(visible) }}
    >
      {pack ? (
        <Duel
          pack={pack}
          minigame={dailyQuiz}
          direction={DAILY_OPTS.direction}
          difficulty={DAILY_OPTS.difficulty}
          best={null}
          practice={null}
          daily={run}
          onMenu={() => void backToHub()}
          account={account}
        />
      ) : (
        <DailySkeleton t={t} />
      )}
    </PortalRoot>
  );
}
