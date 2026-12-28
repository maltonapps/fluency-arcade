import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";

import { HalfHubCard } from "@/features/hub/HalfHubCard";
import { HubCard } from "@/features/hub/HubCard";
import { colors } from "@/theme/theme";

import { dailyQuery } from "./dailyStatus";
import { PixelFlame } from "./PixelFlame";
import { useDayOver } from "./useDayOver";

/** The half card's flame pixel: its 8 rows as tall as LESSONS' and WORDBOOK's icons, 36. */
const HALF_PX = 4.5;

/**
 * The hub's DAILY card, for a signed-in account: the daily challenge, with
 * the streak's DAY n over its top edge (#823), muted and opening nothing once
 * today's is done. Until the status is read (or while offline) it is the
 * card's still frame with no badge, so the account never sees a wrong day.
 * `half` is its half-size card, beside TRAINING (#1463).
 */
export function DailyCard({
  packId,
  half = false,
}: {
  packId: string;
  half?: boolean;
}) {
  const t = useTranslations();
  const router = useRouter();
  const { data, refetch } = useQuery(dailyQuery(packId));
  const stale = useDayOver(data, refetch);
  const status = stale ? undefined : data?.status;
  const done = status?.doneToday ?? false;
  const color = done ? colors.muted : colors.flame;
  const Card = half ? HalfHubCard : HubCard;

  return (
    <Card
      icon={<PixelFlame card={{ color, px: half ? HALF_PX : 6 }} />}
      name={t("daily.tag")}
      badge={
        status && status.streak > 0
          ? t("daily.day", { n: status.streak })
          : undefined
      }
      edge={color}
      dim={done}
      still={!status}
      onPress={status && !done ? () => router.push("/daily") : undefined}
    />
  );
}
