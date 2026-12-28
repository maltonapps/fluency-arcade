import {
  findingsOf,
  type WeakSpots as Spots,
} from "@fluency-arcade/core/features/wordbook/findings";
import { loadPack } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { use } from "react";
import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { unanswered } from "@/features/account/readLimit";
import { wordbookQuery } from "@/features/wordbook/wordbookQueries";

import { FindingsSkeleton } from "./FindingsSkeleton";
import { LockedSpots } from "./LockedFindings";
import { MixedUp } from "./MixedUp";
import { progressStyles as p } from "./progressStyles";
import { RightButSlow } from "./RightButSlow";
import { TripsYouUp } from "./TripsYouUp";
import { TroubleWords } from "./TroubleWords";
import { WeakestTopic } from "./WeakestTopic";

/** WEAK SPOTS, as the web's: the weakest topic (#1056), the way that trips the player up (#1211), and the words mixed up and slow (#1213), each left out when there is none. */
function WeakSpots({ pack, spots }: { pack: LanguagePack; spots: Spots }) {
  const t = useTranslations();

  return (
    <View style={p.card}>
      <Text accessibilityRole="header" style={p.name}>
        {t("wordbook.focus.weakSpots")}
      </Text>
      {spots.weakTopic && <WeakestTopic weak={spots.weakTopic} />}
      {spots.weakWay && <TripsYouUp pack={pack} weak={spots.weakWay} />}
      {spots.mixedUp && <MixedUp pack={pack} pair={spots.mixedUp} />}
      {spots.slow && <RightButSlow pack={pack} slow={spots.slow} />}
    </View>
  );
}

/**
 * What the account's rounds say to work on (round 79, #1414), under the
 * rings: TROUBLE WORDS and WEAK SPOTS, each left out with nothing in it.
 * They come with the Wordbook's own read, so the window switch doesn't
 * change them; if that fails, the page does without them. A free account has
 * its first trouble word, and the rest locked in place.
 */
export function Findings({
  packId,
  locked: waitLocked,
}: {
  packId: string;
  /** Whether the parts are locked as far as is known, for the skeleton. */
  locked: boolean;
}) {
  const pack = use(loadPack(packId));
  const { data, isError, isPaused } = useQuery(wordbookQuery(packId));

  if (!data) {
    return unanswered({ isError, isPaused }) ? null : (
      <FindingsSkeleton locked={waitLocked} />
    );
  }

  const { trouble, spots, locked } = findingsOf(pack, data.boards.today);

  return (
    <>
      {trouble.length > 0 && (
        <TroubleWords
          pack={pack}
          trouble={trouble}
          locked={locked?.trouble ?? 0}
        />
      )}
      {locked && locked.spots.length > 0 && (
        <LockedSpots spots={locked.spots} />
      )}
      {spots && <WeakSpots pack={pack} spots={spots} />}
    </>
  );
}
