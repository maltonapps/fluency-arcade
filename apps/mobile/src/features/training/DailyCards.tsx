import { PREMIUM_ON_SALE } from "@fluency-arcade/core/config/premium";
import type { Premium } from "@fluency-arcade/core/features/premium/premium";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";

import { DailyCard } from "@/features/daily/DailyCard";
import { useDayOver } from "@/features/daily/useDayOver";
import { HalfHubCard } from "@/features/hub/HalfHubCard";
import { HubPair } from "@/features/hub/HubPair";
import { usePremium } from "@/features/premium/usePremium";
import { colors } from "@/theme/theme";

import { DumbbellIcon } from "./DumbbellIcon";
import { trainingTodayQuery } from "./trainingQueries";
import { trainingCardState } from "./trainingSteps";

/** Premium until the server's answer is in: as on the live site, so the hub's cards don't change places there. */
const UNREAD: Premium = { onSale: PREMIUM_ON_SALE, premium: false };

/**
 * DAILY's place on the hub: DAILY alone while premium isn't on sale (ADR
 * 0040), else DAILY and TRAINING as a pair of half cards
 * (round 80). TRAINING is muted like DAILY once today's is done, has the
 * padlock when GET PREMIUM stands in START's place, and is a still frame
 * until it is read or while offline.
 */
export function DailyCards({ packId }: { packId: string }) {
  const t = useTranslations();
  const router = useRouter();
  const { data: premium } = usePremium();
  const { data, refetch } = useQuery({
    ...trainingTodayQuery(packId),
    enabled: premium?.onSale ?? false,
  });
  const stale = useDayOver(data, refetch);
  const state = trainingCardState(
    premium ?? UNREAD,
    stale ? undefined : data?.status,
  );

  if (!state) {
    return <DailyCard packId={packId} />;
  }

  const color = state === "done" ? colors.muted : colors.flame;

  return (
    <HubPair>
      <DailyCard packId={packId} half />
      <HalfHubCard
        icon={<DumbbellIcon color={color} />}
        name={t("training.title")}
        edge={color}
        dim={state === "done"}
        still={state === "still"}
        locked={state === "locked"}
        onPress={
          state === "ready" || state === "locked"
            ? () => router.push("/training")
            : undefined
        }
      />
    </HubPair>
  );
}
