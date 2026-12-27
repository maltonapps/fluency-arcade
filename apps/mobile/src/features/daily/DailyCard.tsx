import { utcDay } from "@fluency-arcade/core/features/daily/daily";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { useTranslations } from "use-intl";

import { HubCard } from "@/features/hub/HubCard";
import { useClock } from "@/lib/useClock";
import { colors } from "@/theme/theme";

import { dailyQuery } from "./dailyStatus";
import { PixelFlame } from "./PixelFlame";

/**
 * The hub's DAILY card, for a signed-in account: the daily challenge, with
 * the streak's DAY n over its top edge (#823), muted and opening nothing once
 * today's is done. Until the status is read (or while offline) it is the
 * card's still frame with no badge, so the account never sees a wrong day.
 */
export function DailyCard({ packId }: { packId: string }) {
  const t = useTranslations();
  const router = useRouter();
  const deviceNow = useClock();
  const { data, refetch } = useQuery(dailyQuery(packId));
  const status = data?.status;
  // The server's clock, not the phone's: the day changes when the server says so.
  const now = new Date(deviceNow + (data?.ahead ?? 0));
  const stale = status != null && status.day !== utcDay(now);

  // A new UTC day started while the hub was open: read today's status.
  useEffect(() => {
    if (stale) {
      void refetch();
    }
  }, [stale, refetch]);

  if (!status || stale) {
    return (
      <HubCard
        icon={<PixelFlame card={{ color: colors.flame }} />}
        name={t("daily.tag")}
        edge={colors.flame}
        still
      />
    );
  }

  const badge =
    status.streak > 0 ? t("daily.day", { n: status.streak }) : undefined;

  if (status.doneToday) {
    return (
      <HubCard
        icon={<PixelFlame card={{ color: colors.muted }} />}
        name={t("daily.tag")}
        badge={badge}
        edge={colors.muted}
        dim
      />
    );
  }

  return (
    <HubCard
      icon={<PixelFlame card={{ color: colors.flame }} />}
      name={t("daily.tag")}
      badge={badge}
      edge={colors.flame}
      onPress={() => router.push("/daily")}
    />
  );
}
