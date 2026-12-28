import type {
  Findings as Found,
  WeakSpots as Spots,
} from "@fluency-arcade/core/features/wordbook/findings";
import type { WeakSpot } from "@fluency-arcade/core/features/wordbook/wordbook";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { type ReactNode, useId } from "react";

import { LockedSpot } from "./LockedFindings";
import { MixedUp } from "./MixedUp";
import { RightButSlow } from "./RightButSlow";
import { TripsYouUp } from "./TripsYouUp";
import { TroubleWords } from "./TroubleWords";
import { WeakestTopic } from "./WeakestTopic";

import f from "./findings.module.css";

/** WEAK SPOTS' card. */
function SpotsCard({ children }: { children: ReactNode }) {
  const t = useTranslations();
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
function WeakSpots({ pack, spots }: { pack: LanguagePack; spots: Spots }) {
  return (
    <SpotsCard>
      {spots.weakTopic && <WeakestTopic weak={spots.weakTopic} />}
      {spots.weakWay && <TripsYouUp pack={pack} weak={spots.weakWay} />}
      {spots.mixedUp && <MixedUp pack={pack} pair={spots.mixedUp} />}
      {spots.slow && <RightButSlow pack={pack} slow={spots.slow} />}
    </SpotsCard>
  );
}

/** WEAK SPOTS for a free account: the ones found, each locked. */
export function LockedSpots({ spots }: { spots: readonly WeakSpot[] }) {
  return (
    <SpotsCard>
      {spots.map((spot) => (
        <LockedSpot key={spot} spot={spot} />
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
  pack,
  findings: { trouble, spots, locked },
}: {
  pack: LanguagePack;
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
          pack={pack}
          trouble={trouble}
          locked={locked?.trouble ?? 0}
        />
      )}
      {spots && <WeakSpots pack={pack} spots={spots} />}
      {lockedSpots.length > 0 && <LockedSpots spots={lockedSpots} />}
    </div>
  );
}
