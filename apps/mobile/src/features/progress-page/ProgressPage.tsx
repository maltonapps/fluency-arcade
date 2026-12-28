import type { ShownBreakdown } from "@fluency-arcade/core/features/progress-page/breakdown";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { useQuery } from "@tanstack/react-query";
import { Redirect } from "expo-router";
import { type ReactNode, Suspense, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { unanswered } from "@/features/account/readLimit";
import { LoadFailed } from "@/features/wordbook/Messages";
import { Panel } from "@/features/wordbook/Panel";
import { progressQuery } from "@/features/wordbook/wordbookQueries";
import { wordbookStyles } from "@/features/wordbook/wordbookStyles";
import { colors } from "@/theme/theme";

import { BreakdownTable } from "./BreakdownTable";
import { CoverageCard } from "./CoverageCard";
import { FiguresCard } from "./FiguresCard";
import { Findings } from "./Findings";
import { FindingsSkeleton } from "./FindingsSkeleton";
import { LanesCard } from "./LanesCard";
import { LockedBreakdown } from "./LockedBreakdown";
import { ProgressHead } from "./ProgressHead";
import { progressStyles as p } from "./progressStyles";
import { useStatsLocked } from "./useStatsLocked";

/**
 * The head, the figure rings, what to work on (`Findings`), the lanes and
 * PACK COVERAGE, for the window. While its figures load (a new window never
 * shows the last one's) every name is in place and the numbers are flat
 * blocks, so nothing moves when they arrive; if the read fails, the
 * load-failed line with RETRY, alone. A free account's premium parts are
 * `locked`.
 */
function Charts({
  packId,
  window,
  by,
  locked,
}: {
  packId: string;
  window: ProgressWindow;
  by: ShownBreakdown;
  locked: boolean;
}) {
  const t = useTranslations();
  const { data, refetch, isError, isPaused } = useQuery(
    progressQuery(packId, window),
  );

  if (!data && unanswered({ isError, isPaused })) {
    return (
      <Panel>
        <LoadFailed
          text={t("progressPage.loadFailed")}
          onRetry={() => void refetch()}
        />
      </Panel>
    );
  }

  const series = data?.series ?? null;
  const coverage = data?.coverage ?? null;

  return (
    <>
      <ProgressHead
        pack={getPackShell(packId)}
        window={window}
        by={by}
        series={series}
        locked={locked}
      />
      {!data && (
        <Text
          accessibilityRole="text"
          accessibilityLiveRegion="polite"
          style={p.status}
        >
          {t("progressPage.loading")}
        </Text>
      )}
      <Part still={!data}>
        <FiguresCard
          window={window}
          series={series}
          total={coverage?.reduce((n, c) => n + c.size, 0) ?? 0}
          locked={locked}
        />
      </Part>
      <Suspense fallback={<FindingsSkeleton locked={locked} />}>
        <Findings packId={packId} locked={locked} />
      </Suspense>
      <Part still={!data}>
        <LanesCard window={window} series={series} locked={locked} />
        <CoverageCard coverage={coverage} />
      </Part>
    </>
  );
}

/** Some of the window's cards; `still`, while they are blocks, hides them from screen readers and touch. */
function Part({ still, children }: { still: boolean; children: ReactNode }) {
  return (
    <View
      accessibilityElementsHidden={still}
      importantForAccessibility={still ? "no-hide-descendants" : "auto"}
      pointerEvents={still ? "none" : "auto"}
      style={styles.parts}
    >
      {children}
    </View>
  );
}

/** The room for BREAKDOWN's name over its switch, as the web's `.area` has it on a phone: the switch keeps its place even at the top edge. */
const NAME_ROOM = 60;

/**
 * The Progress page (#606, round 73 option B's phone boards, #1093): BACK
 * to the Wordbook and the title in the top bar, over the window's figures, what
 * to work on (#1414) and BREAKDOWN (#1055), in one scroll; each reads on its own, so a new breakdown keeps
 * the charts. A free account sees the premium parts locked while premium is
 * on sale (#1435), and a route that names one opens the premium screen.
 */
export function ProgressPage({
  packId,
  window,
  by,
  premium,
}: {
  packId: string;
  window: ProgressWindow;
  by: ShownBreakdown;
  /** Whether the route names a premium part (`namesPremium`). */
  premium: boolean;
}) {
  const t = useTranslations();
  const { data } = useQuery(progressQuery(packId, window));
  const locked = useStatsLocked(packId, data);
  // How much of the page shows at once.
  const [room, setRoom] = useState(0);

  if (locked && premium) {
    return <Redirect href="/premium" />;
  }

  return (
    <Screen>
      <ScrollView onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
        <View style={wordbookStyles.page}>
          <AreaHeader
            title={t("progressPage.title")}
            strip={colors.player}
            back="/wordbook"
            sound={false}
          />
          <View style={styles.parts}>
            <Charts packId={packId} window={window} by={by} locked={locked} />
            {locked ? (
              <LockedBreakdown packId={packId} />
            ) : (
              // At least the room, so the page is never too short for where it is scrolled when a breakdown with fewer cards shows (#1484).
              <View style={{ minHeight: room + NAME_ROOM }}>
                <BreakdownTable packId={packId} window={window} by={by} />
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // The gap between the cards (round 73's 24px).
  parts: { gap: 24 },
});
