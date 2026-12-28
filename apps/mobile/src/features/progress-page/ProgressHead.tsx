import type { ShownBreakdown } from "@fluency-arcade/core/features/progress-page/breakdown";
import type {
  ProgressSeries,
  ProgressWindow,
} from "@fluency-arcade/core/features/progress-page/progressSeries";
import { dayText } from "@fluency-arcade/core/features/progress-page/progressText";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

import { HelpButton } from "./HelpButton";
import { WindowSwitch } from "./WindowSwitch";

/** How long the account has played the pack: a flat block while loading. */
function Since({ series }: { series: ProgressSeries | null }) {
  const t = useTranslations();
  const lang = useLocale();

  if (!series) {
    return <View style={styles.sinceBlock} />;
  }

  const { since } = series;

  if (!since) {
    return (
      <Text numberOfLines={1} style={styles.since}>
        {t("progressPage.firstWeek")}
      </Text>
    );
  }

  const date = dayText(since, series.points.at(-1)?.end ?? since, lang);

  return (
    <Text numberOfLines={1} style={styles.since}>
      {series.firstWeek
        ? t("progressPage.firstWeekSince", { date })
        : t("progressPage.since", { date })}
    </Text>
  );
}

/**
 * The Progress page's head (round 73, option B's phone board): the pack
 * and how long the account has played it beside the ? button, over the
 * window switch. It stays live while the figures load (`series` null, the
 * since line a flat block), so ? and the switch can be tapped.
 */
export function ProgressHead({
  pack,
  window,
  by,
  series,
  locked,
}: {
  pack: PackShell;
  window: ProgressWindow;
  /** The breakdown's switch, which the ? dialog explains. */
  by: ShownBreakdown;
  /** Null while loading. */
  series: ProgressSeries | null;
  /** A free account, whose longer windows are premium. */
  locked: boolean;
}) {
  return (
    <View style={styles.head}>
      <View style={styles.packLine}>
        <View style={styles.pack}>
          <Text numberOfLines={1} style={styles.lang}>
            {pack.meta.target.name.toUpperCase()}
          </Text>
          <Since series={series} />
        </View>
        <HelpButton by={by} pack={pack} />
      </View>
      <WindowSwitch window={window} locked={locked} />
    </View>
  );
}

/** The pack's lines' height, which the since line's loading block takes. */
const PACK_LINE = 16;

const styles = StyleSheet.create({
  head: { gap: 12, marginRight: 8 },
  packLine: { flexDirection: "row", alignItems: "center", gap: 12 },
  pack: { flex: 1, gap: 4, alignItems: "flex-start" },
  lang: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    lineHeight: PACK_LINE,
    letterSpacing: 3,
    color: colors.board,
  },
  since: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    lineHeight: PACK_LINE,
    letterSpacing: 1,
    color: colors.line,
  },
  // A light block on the dark grid.
  sinceBlock: {
    width: 160,
    height: PACK_LINE,
    backgroundColor: "rgba(214, 201, 221, 0.22)",
  },
});
