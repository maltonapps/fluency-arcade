import type { ShownBreakdown } from "@fluency-arcade/core/features/progress-page/breakdown";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { useQuery } from "@tanstack/react-query";
import { type ReactNode, Suspense } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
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
import { ProgressHead } from "./ProgressHead";
import { progressStyles as p } from "./progressStyles";

/**
 * The head, the figure rings, what to work on (`Findings`), the lanes and
 * PACK COVERAGE, for the window. While its figures load (a new window never
 * shows the last one's) every name is in place and the numbers are flat
 * blocks, so nothing moves when they arrive; if the read fails, the
 * load-failed line with RETRY, alone.
 */
function Charts({
  packId,
  window,
  by,
}: {
  packId: string;
  window: ProgressWindow;
  by: ShownBreakdown;
}) {
  const t = useTranslations();
  const { data, isError, refetch } = useQuery(progressQuery(packId, window));

  if (!data && isError) {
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
        />
      </Part>
      <Suspense fallback={<FindingsSkeleton />}>
        <Findings packId={packId} />
      </Suspense>
      <Part still={!data}>
        <LanesCard window={window} series={series} />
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

/**
 * The Progress page (#606, round 73 option B's phone boards, #1093): BACK
 * to the Wordbook and the title in the top bar, over the window's figures, what
 * to work on (#1414) and BREAKDOWN (#1055), in one scroll; each reads on its own, so a new breakdown keeps
 * the charts.
 */
export function ProgressPage({
  packId,
  window,
  by,
}: {
  packId: string;
  window: ProgressWindow;
  by: ShownBreakdown;
}) {
  const t = useTranslations();

  return (
    <Screen>
      <ScrollView>
        <View style={wordbookStyles.page}>
          <AreaHeader
            title={t("progressPage.title")}
            strip={colors.player}
            back="/wordbook"
            sound={false}
          />
          <View style={styles.parts}>
            <Charts packId={packId} window={window} by={by} />
            <BreakdownTable packId={packId} window={window} by={by} />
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
