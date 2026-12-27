import type { ShownBreakdown } from "@fluency-arcade/core/features/progress-page/breakdown";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { useQuery } from "@tanstack/react-query";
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
import { progressStyles as p } from "./progressStyles";
import { ProgressHead, ProgressView } from "./ProgressView";

/**
 * The window's charts: its own skeleton until they are read (a new window
 * never shows the last one's), the load-failed line with RETRY if the
 * read fails.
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
  const head = (
    <ProgressHead
      pack={getPackShell(packId)}
      window={window}
      by={by}
      series={data?.series ?? null}
    />
  );

  if (data) {
    return (
      <>
        {head}
        <ProgressView window={window} progress={data} />
      </>
    );
  }

  return isError ? (
    <Panel>
      <LoadFailed
        text={t("progressPage.loadFailed")}
        onRetry={() => void refetch()}
      />
    </Panel>
  ) : (
    <>
      {head}
      <Text
        accessibilityRole="text"
        accessibilityLiveRegion="polite"
        style={p.status}
      >
        {t("progressPage.loading")}
      </Text>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={styles.parts}
      >
        <ProgressView window={window} progress={null} />
      </View>
    </>
  );
}

/**
 * The Progress page (#606, round 73 option B's phone boards, #1093): BACK
 * to the Wordbook and the title in the top bar, over the window's figures and
 * BREAKDOWN (#1055), in one scroll; each reads on its own, so a new breakdown keeps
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
