import {
  type BreakdownRow as Row,
  breakdownsOf,
  type ShownBreakdown,
} from "@fluency-arcade/core/features/progress-page/breakdown";
import {
  offeredIds,
  type OfferedRows,
  offeredRows,
} from "@fluency-arcade/core/features/progress-page/offeredRows";
import { readBy } from "@fluency-arcade/core/features/progress-page/progressParams";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { TOPICS } from "@fluency-arcade/core/packs/topics";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Suspense, use } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { unanswered } from "@/features/account/readLimit";
import { LoadFailed } from "@/features/wordbook/Messages";
import { breakdownQuery } from "@/features/wordbook/wordbookQueries";

import { Rows } from "./BreakdownRows";
import { progressStyles as p } from "./progressStyles";
import { Tabs } from "./Tabs";

/** The switches a pack offering these rows shows: SKILL, DIFFICULTY and PROMPT, then TOPIC and GRAMMAR where it has rows for them. */
const shownBreakdowns = (offered: OfferedRows) =>
  breakdownsOf(offeredIds(offered));

/** What the skeleton holds room for until the pack's words are in: every topic (each pack offers them all), no grammar point, and SKILL's first six rows, as the grammar groups after them differ by pack. */
const BEFORE_PACK: OfferedRows = { topics: TOPICS, grammar: [], groups: [] };

/**
 * The table with its switch: the rows once read, their
 * skeleton while they load (`rows` null, the pack's too), the load-failed
 * line with RETRY if the read fails.
 */
function Table({
  packId,
  window,
  by,
  offered,
  rows,
  failed,
}: {
  packId: string;
  window: ProgressWindow;
  by: ShownBreakdown;
  offered: OfferedRows;
  rows: Row[] | null;
  /** The read failed: its RETRY. */
  failed: (() => void) | null;
}) {
  const t = useTranslations();
  const router = useRouter();
  const shared = { packId, window, by, offered };

  return (
    <View style={[p.card, styles.table]}>
      <View style={styles.top}>
        <Text accessibilityRole="header" style={p.name}>
          {t("progressPage.breakdown.name")}
        </Text>
        <Tabs
          label={t("progressPage.breakdown.switchLabel")}
          options={shownBreakdowns(offered).map((b) => ({
            value: b,
            label: t(`progressPage.breakdown.by.${b}`),
          }))}
          selected={by}
          onSelect={(b) => router.setParams({ by: b })}
          onCard
        />
      </View>
      {rows ? (
        <Rows key={`${window}:${by}`} {...shared} rows={rows} />
      ) : failed ? (
        <LoadFailed text={t("progressPage.loadFailed")} onRetry={failed} />
      ) : (
        <>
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
          >
            <Rows {...shared} rows={null} />
          </View>
        </>
      )}
    </View>
  );
}

/** The table once the pack's words are in: its offered topics and grammar points, TOPIC's and GRAMMAR's rows, and the rows read for `by`, SKILL if the pack offers none for it. */
function PackTable({
  packId,
  window,
  by,
}: {
  packId: string;
  window: ProgressWindow;
  by: ShownBreakdown;
}) {
  const offered = offeredRows(use(loadPack(packId)));
  const shown = readBy({ by }, shownBreakdowns(offered), "skill");
  const { data, refetch, isError, isPaused } = useQuery(
    breakdownQuery(packId, window, shown, offeredIds(offered)),
  );

  return (
    <Table
      packId={packId}
      window={window}
      by={shown}
      offered={offered}
      rows={data ?? null}
      failed={unanswered({ isError, isPaused }) ? () => void refetch() : null}
    />
  );
}

/**
 * BREAKDOWN under PACK COVERAGE (#1055; round 73 option B's phone board,
 * #1093): the SKILL / DIFFICULTY / PROMPT / TOPIC / GRAMMAR switch (#604, #1034,
 * #1054), two by two, which sets the screen's `by` route param, then a
 * card per skill, difficulty, prompt kind, offered topic or offered grammar
 * point; what each counts is in the ? dialog. A new breakdown or window shows the rows' skeleton until they are read;
 * a failed read the load-failed line with RETRY. Until the pack's words
 * are in, the skeleton holds every topic's room (each pack offers them
 * all); the Wordbook that opens the page has read the pack already.
 */
export function BreakdownTable({
  packId,
  window,
  by,
}: {
  packId: string;
  window: ProgressWindow;
  by: ShownBreakdown;
}) {
  return (
    <Suspense
      fallback={
        <Table
          packId={packId}
          window={window}
          by={by}
          offered={BEFORE_PACK}
          rows={null}
          failed={null}
        />
      }
    >
      <PackTable packId={packId} window={window} by={by} />
    </Suspense>
  );
}

const styles = StyleSheet.create({
  // A card's look, its 16 between the head and the cards.
  table: { gap: 16, marginBottom: 8 },
  top: { gap: 12 },
});
