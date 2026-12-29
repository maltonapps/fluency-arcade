import type { DailyItem } from "@fluency-arcade/core/features/daily/dailySet";
import { StyleSheet, Text } from "react-native";
import {
  type DateTimeFormatOptions,
  useFormatter,
  useTranslations,
} from "use-intl";

import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

/** How many phrases and words the day's set has, and on a desktop its day ("Mon 14 Dec", whatever order the locale gives the parts). */
export function DailyCounts({
  items,
  day,
}: {
  items: DailyItem[];
  day: string;
}) {
  const t = useTranslations();
  const format = useFormatter();
  const wide = useWide() !== null;
  const phrases = items.filter((i) => i.kind === "phrase").length;
  const at = new Date(`${day}T00:00:00Z`);
  const part = (options: DateTimeFormatOptions) =>
    format.dateTime(at, { ...options, timeZone: "UTC" });

  return (
    <Text style={[styles.counts, wide && styles.wideCounts]}>
      {[
        ...(phrases > 0 ? [t("daily.learn.phrases", { n: phrases })] : []),
        t("daily.learn.words", { n: items.length - phrases }),
        ...(wide
          ? [
              t("daily.learn.date", {
                weekday: part({ weekday: "short" }),
                day: part({ day: "numeric" }),
                month: part({ month: "short" }),
              }),
            ]
          : []),
      ].join(" · ")}
    </Text>
  );
}

const styles = StyleSheet.create({
  counts: { fontFamily: fonts.words, fontSize: 17, color: colors.line },
  wideCounts: { flexGrow: 1, flexShrink: 1 },
});
