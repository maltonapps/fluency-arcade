import { useQuery } from "@tanstack/react-query";
import { StyleSheet, Switch, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useSettings } from "@/features/settings/SettingsProvider";
import { useInFlight } from "@/lib/useInFlight";
import { colors, fonts } from "@/theme/theme";

import { allowedQuery, allowReminders } from "./dailyReminder";

/**
 * The account page's NOTIFICATIONS (round 50, option A3): React Native's own
 * switch in our colours turns the daily reminder on or off. Turning it on
 * asks for permission then and only then; refused, it just stays off, and
 * refused for good, it opens the phone's settings. The setting is then kept
 * on, so permission given there turns the reminder on. The switch shows on
 * only while the phone lets the app notify (#1397).
 */
export function NotificationsRow() {
  const t = useTranslations();
  const { reminder, setReminderOn } = useSettings();
  const { start, stop } = useInFlight<true>();
  const { data: allowed, refetch } = useQuery(allowedQuery);

  const change = async (on: boolean) => {
    if (!on) {
      setReminderOn(false);

      return;
    }

    if (!start(true)) {
      return;
    }

    const answer = await allowReminders(t("account.reminder.channel"));

    await refetch();
    stop();

    if (answer !== "refused") {
      setReminderOn(true);
    }
  };

  return (
    <View style={styles.row}>
      <Text style={styles.name}>{t("account.reminder.title")}</Text>
      <Switch
        accessibilityLabel={t("account.reminder.title")}
        // Not read yet, or the read failed: the setting alone.
        value={reminder === "on" && allowed !== false}
        onValueChange={(on) => void change(on)}
        trackColor={{ false: colors.line, true: colors.accent }}
        ios_backgroundColor={colors.line}
        thumbColor={colors.ink}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
    minHeight: 44,
  },
  name: {
    flexShrink: 1,
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 3,
    color: colors.muted,
  },
});
