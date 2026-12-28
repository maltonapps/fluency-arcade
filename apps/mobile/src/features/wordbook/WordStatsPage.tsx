import type { SpeedRange } from "@fluency-arcade/core/features/wordbook/speedLanes";
import { findItem, loadPack } from "@fluency-arcade/core/packs/index";
import { useQuery } from "@tanstack/react-query";
import { Redirect } from "expo-router";
import { Suspense, use } from "react";
import { ScrollView, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { ApiError } from "@/features/account/api";
import { unanswered } from "@/features/account/readLimit";
import { colors } from "@/theme/theme";

import { LoadFailed, Message } from "./Messages";
import { Panel } from "./Panel";
import { wordStatsQuery } from "./wordbookQueries";
import { wordbookStyles } from "./wordbookStyles";
import { WordStatsCard } from "./WordStatsCard";
import { WordStatsSkeleton } from "./WordStatsSkeleton";

/** What the page shows when there is no such word in the account's Wordbook. */
function WordStatsNotFound() {
  const t = useTranslations();

  return (
    <Panel>
      <Message title={t("notFound.title")} text={t("notFound.body")} />
    </Panel>
  );
}

/**
 * The word's card once the pack and its stats are read: its skeleton
 * until then, the load-failed line with RETRY if the read fails (as the
 * Wordbook shows a guest), and not found for an item the pack doesn't
 * have, one the account never answered, or one only typed in Typing race
 * (which the Wordbook leaves out), as the web's page.
 */
function WordStats({
  packId,
  itemId,
  range,
  games,
}: {
  packId: string;
  itemId: string;
  range: SpeedRange;
  games: string | undefined;
}) {
  const pack = use(loadPack(packId));
  const item = findItem(pack, itemId);
  const { data, error, refetch, isError, isPaused } = useQuery(
    wordStatsQuery(packId, itemId),
  );

  if (
    !item ||
    data?.label === null ||
    (error instanceof ApiError && error.status === 404)
  ) {
    return <WordStatsNotFound />;
  }

  // A premium page (#1435): a free account's opens the premium screen.
  if (data?.locked) {
    return <Redirect href="/premium" />;
  }

  if (data?.label) {
    return (
      <WordStatsCard
        pack={pack}
        item={item}
        stats={data}
        label={data.label}
        range={range}
        games={games}
      />
    );
  }

  return unanswered({ isError, isPaused }) ? (
    <Panel>
      <LoadFailed onRetry={() => void refetch()} />
    </Panel>
  ) : (
    <WordStatsSkeleton />
  );
}

/**
 * A word stats page (#1049, round 72 v2 B's phone boards), opened from
 * MORE › on an opened Wordbook row: BACK to the Wordbook (which keeps its
 * place, as it stays under this screen) and the title strip over the
 * word's card, in one scroll. The range and chosen games are the route's
 * params, so going back and forth keeps them.
 */
export function WordStatsPage({
  packId,
  itemId,
  range,
  games,
}: {
  /** Null for a pack the route names that doesn't exist. */
  packId: string | null;
  itemId: string;
  range: SpeedRange;
  games: string | undefined;
}) {
  const t = useTranslations();

  return (
    <Screen>
      <ScrollView>
        <View style={wordbookStyles.page}>
          <AreaHeader
            title={t("wordStats.title")}
            strip={colors.player}
            back="/wordbook"
            backLabel={t("wordStats.backAria")}
            sound={false}
          />
          {packId === null ? (
            <WordStatsNotFound />
          ) : (
            <Suspense fallback={<WordStatsSkeleton />}>
              <WordStats
                packId={packId}
                itemId={itemId}
                range={range}
                games={games}
              />
            </Suspense>
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}
