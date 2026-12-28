import type {
  Findings as Found,
  WeakSpots as Spots,
} from "@fluency-arcade/core/features/wordbook/findings";
import type { FoundPack } from "@fluency-arcade/core/features/wordbook/findings";
import type { WeakSpot } from "@fluency-arcade/core/features/wordbook/wordbook";
import { type ReactNode, useId } from "react";

import { LockedSpot } from "./LockedFindings.tsx";
import { MixedUp } from "./MixedUp.tsx";
import type { ProgressSite } from "./progressSite.ts";
import { RightButSlow } from "./RightButSlow.tsx";
import { TripsYouUp } from "./TripsYouUp.tsx";
import { TroubleWords } from "./TroubleWords.tsx";
import { WeakestTopic } from "./WeakestTopic.tsx";

import f from "./findings.module.css";

/** WEAK SPOTS' card. */
function SpotsCard({
  site,
  children,
}: {
  site: ProgressSite;
  children: ReactNode;
}) {
  const { t } = site;
  const id = useId();

  return (
    <section aria-labelledby={id} className={f.card}>
      <h2 id={id} className={f.title}>
        {t("wordbook.focus.weakSpots")}
      </h2>
      {children}
    </section>
  );
}

/** WEAK SPOTS: the weakest topic (#1033), the way that trips the player up (#592), and the words mixed up and slow (#1212), each left out when there is none. */
function WeakSpots({
  site,
  pack,
  spots,
}: {
  site: ProgressSite;
  pack: FoundPack;
  spots: Spots;
}) {
  return (
    <SpotsCard site={site}>
      {spots.weakTopic && <WeakestTopic site={site} weak={spots.weakTopic} />}
      {spots.weakWay && (
        <TripsYouUp site={site} pack={pack} weak={spots.weakWay} />
      )}
      {spots.mixedUp && (
        <MixedUp site={site} pack={pack} pair={spots.mixedUp} />
      )}
      {spots.slow && <RightButSlow site={site} pack={pack} slow={spots.slow} />}
    </SpotsCard>
  );
}

/** WEAK SPOTS for a free account: the ones found, each locked. */
export function LockedSpots({
  site,
  spots,
}: {
  site: ProgressSite;
  spots: readonly WeakSpot[];
}) {
  return (
    <SpotsCard site={site}>
      {spots.map((spot) => (
        <LockedSpot site={site} key={spot} spot={spot} />
      ))}
    </SpotsCard>
  );
}

/**
 * What the account's rounds say to work on (round 79, #1414), under the
 * Progress page's rings: TROUBLE WORDS and WEAK SPOTS, side by side on a
 * wide page, one alone taking the width, nothing with neither. Their own
 * days, whatever the window switch says. A free account has its first
 * trouble word, and the rest locked in place.
 */
export function Findings({
  site,
  pack,
  findings: { trouble, spots, locked },
}: {
  site: ProgressSite;
  pack: FoundPack;
  findings: Found;
}) {
  const lockedSpots = locked?.spots ?? [];

  if (trouble.length === 0 && !spots && lockedSpots.length === 0) {
    return null;
  }

  return (
    <div className={f.findings}>
      {trouble.length > 0 && (
        <TroubleWords
          site={site}
          pack={pack}
          trouble={trouble}
          locked={locked?.trouble ?? 0}
        />
      )}
      {spots && <WeakSpots site={site} pack={pack} spots={spots} />}
      {lockedSpots.length > 0 && (
        <LockedSpots site={site} spots={lockedSpots} />
      )}
    </div>
  );
}
