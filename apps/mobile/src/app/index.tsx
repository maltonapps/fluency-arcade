import { useQuery } from "@tanstack/react-query";
import { Redirect } from "expo-router";
import { Suspense, useEffect, useEffectEvent } from "react";

import { Screen } from "@/components/Screen";
import { authClient } from "@/features/account/authClient";
import { Hub } from "@/features/hub/Hub";
import { LanguageStep } from "@/features/language/LanguageStep";
import {
  asksPlayed,
  firstScreen,
  levelCheckToKeep,
} from "@/features/level-check/firstScreen";
import { LevelCheck } from "@/features/level-check/LevelCheck";
import { playedQuery } from "@/features/level-check/levelQueries";
import { useLinkedGame } from "@/features/play-link/startLink";
import { useSettings } from "@/features/settings/SettingsProvider";
import { WideScreen } from "@/lib/WideScreen";

/** The hub's loading state: the dark grid alone, as every screen has while it loads. */
const LOADING = <Screen>{null}</Screen>;

/**
 * The first screen: the language step until a language is chosen, then the
 * level check for an account with no game yet on a device that hasn't had
 * it (`firstScreen`), else the hub. Finishing or skipping the check
 * remembers it, which shows the hub. An account the server says has played
 * is remembered too, so its next opening shows the hub at once (#1440). In a
 * browser a PLAY link's game opens in its place (#1525).
 */
export default function Home() {
  const linked = useLinkedGame();

  return linked ? <Redirect href={linked} /> : <FirstScreen />;
}

function FirstScreen() {
  const { packId, levelCheck, keepPlayed } = useSettings();
  const { data: session } = authClient.useSession();
  const opening = { packId, levelCheck, accountId: session?.user.id ?? null };
  const { data, isError } = useQuery({
    ...playedQuery(opening.accountId),
    enabled: asksPlayed(opening),
  });
  const asked = {
    ...opening,
    played: isError ? "failed" : (data ?? "loading"),
  } as const;
  const screen = firstScreen(asked);
  const toKeep = levelCheckToKeep(asked);
  const keep = useEffectEvent(keepPlayed);

  useEffect(() => {
    if (toKeep) {
      keep(toKeep);
    }
  }, [toKeep]);

  // packId is null only on the language step; checked again for its type.
  if (screen === "language" || packId == null) {
    return (
      <WideScreen frame="menu">
        <LanguageStep />
      </WideScreen>
    );
  }

  if (screen === "loading") {
    return LOADING;
  }

  return screen === "check" ? (
    <WideScreen frame="menu">
      <Suspense fallback={LOADING}>
        <LevelCheck packId={packId} place="first" />
      </Suspense>
    </WideScreen>
  ) : (
    <WideScreen frame="menu">
      <Hub packId={packId} />
    </WideScreen>
  );
}
