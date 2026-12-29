import { menuDaily } from "@fluency-arcade/core/features/daily/daily";
import { useQuery } from "@tanstack/react-query";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { dailyQuery } from "@/features/daily/dailyStatus";
import { PixelFlame } from "@/features/daily/PixelFlame";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { LinkedTick } from "./LinkedTick";
import { MENU_ROLES } from "./menuRoles";
import { MenuRow, RowFace } from "./MenuRow";
import { menuStyles } from "./menuStyles";

/**
 * DAILY (the web's `DailyRow`): today's daily challenge with the streak's
 * day, or, once it is done, a greyed row marked DONE that opens nothing.
 * Until the daily status is read it isn't there on a phone, and holds its
 * place on a desktop, opening nothing, as on the website.
 */
export function DailyRow({
  packId,
  onPress,
}: {
  packId: string;
  onPress: () => void;
}) {
  const t = useTranslations();
  const wide = useWide() !== null;
  const { data } = useQuery(dailyQuery(packId));

  if (!data) {
    return wide ? (
      <View
        accessibilityRole={MENU_ROLES.off}
        aria-disabled
        style={[menuStyles.row, menuStyles.wideRow]}
      >
        <RowFace mark={<PixelFlame />} name={t("daily.tag")} />
      </View>
    ) : null;
  }

  const daily = menuDaily(data.status);

  if (daily.done) {
    return (
      <View
        accessible
        accessibilityRole={MENU_ROLES.off}
        accessibilityLabel={t("account.menu.dailyDoneAria")}
        aria-disabled
        style={[
          menuStyles.row,
          wide && menuStyles.wideRow,
          styles.done,
          wide && styles.wideDone,
        ]}
      >
        <RowFace
          mark={<PixelFlame />}
          name={t("daily.tag")}
          dim
          value={
            <View style={styles.doneValue}>
              <LinkedTick color={colors.goodInk} />
              <Text style={styles.doneText}>{t("account.menu.dailyDone")}</Text>
            </View>
          }
        />
      </View>
    );
  }

  return (
    <MenuRow
      mark={<PixelFlame />}
      name={t("daily.tag")}
      value={
        daily.streak === null ? undefined : (
          <Text style={styles.value}>
            {t("daily.day", { n: daily.streak })}
          </Text>
        )
      }
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  value: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.softInk,
  },
  done: { backgroundColor: colors.track },
  wideDone: { borderColor: colors.trackEdge, boxShadow: "none" },
  doneValue: { flexDirection: "row", alignItems: "center", gap: 6 },
  doneText: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.goodInk,
  },
});
