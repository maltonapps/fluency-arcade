import { menuDaily } from "@fluency-arcade/core/features/daily/daily";
import { langText } from "@fluency-arcade/core/game/types";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelArt } from "@/components/ui/PixelArt";
import { dailyQuery } from "@/features/daily/dailyStatus";
import { PixelFlame } from "@/features/daily/PixelFlame";
import { BookArt } from "@/features/wordbook/BookArt";
import { wordbookQuery } from "@/features/wordbook/wordbookQueries";
import { colors, fonts } from "@/theme/theme";

import { LinkedTick } from "./LinkedTick";
import { menuStyles } from "./menuStyles";

/** The web's 6 × 7 person (`AccountIcon`): its outline, and the face in teal. */
const PERSON_ROWS = [
  "011110",
  "100001",
  "100001",
  "011110",
  "000000",
  "111111",
  "111111",
] as const;
const FACE_ROWS = ["000000", "011110", "011110"] as const;

/** One of the account menu's rows: its mark, name and an optional value; a tap closes the menu and opens its screen, or ABOUT's dialog. */
export function MenuRow({
  mark,
  name,
  value,
  label,
  onPress,
}: {
  mark: ReactNode;
  name: string;
  value?: ReactNode;
  /** The row's accessible name, when its value alone doesn't say what it is. */
  label?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={menuStyles.row}
    >
      <View style={styles.mark}>{mark}</View>
      <Text style={[menuStyles.rowName, menuStyles.grow]}>{name}</Text>
      {value}
    </Pressable>
  );
}

/** WORDBOOK, with the count of items ever missed once the Wordbook is read (the web's `WordbookRow`). */
export function WordbookRow({
  packId,
  onPress,
}: {
  packId: string;
  onPress: () => void;
}) {
  const t = useTranslations();
  const { data: missed } = useQuery({
    ...wordbookQuery(packId),
    select: (wordbook) => wordbook.missed,
  });

  return (
    <MenuRow
      mark={<BookArt px={2} color={colors.ink} />}
      name={t("wordbook.title")}
      value={missed ? <Text style={styles.count}>{missed}</Text> : null}
      // The row shows the count as a bare number; its label says what it counts.
      label={
        !missed
          ? undefined
          : missed === 1
            ? t("wordbook.missedRowAriaOne")
            : t("wordbook.missedRowAria", { n: missed })
      }
      onPress={onPress}
    />
  );
}

/**
 * DAILY (the web's `DailyRow`): today's daily challenge with the streak's
 * day, or, once it is done, a greyed row marked DONE that opens nothing.
 * Not there until the daily status is read.
 */
export function DailyRow({
  packId,
  onPress,
}: {
  packId: string;
  onPress: () => void;
}) {
  const t = useTranslations();
  const { data } = useQuery(dailyQuery(packId));

  if (!data) {
    return null;
  }

  const daily = menuDaily(data.status);

  if (daily.done) {
    return (
      <View
        accessible
        accessibilityLabel={t("account.menu.dailyDoneAria")}
        aria-disabled
        style={[menuStyles.row, styles.done]}
      >
        <View style={styles.mark}>
          <PixelFlame />
        </View>
        <Text style={[menuStyles.rowName, menuStyles.grow, styles.doneName]}>
          {t("daily.tag")}
        </Text>
        <View style={styles.doneValue}>
          <LinkedTick color={colors.goodInk} />
          <Text style={styles.doneText}>{t("account.menu.dailyDone")}</Text>
        </View>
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

/** LANGUAGE and the chosen language's own name: opens the language step. */
export function LanguageRow({
  packId,
  onPress,
}: {
  packId: string;
  onPress: () => void;
}) {
  const t = useTranslations();
  const { target } = getPackShell(packId).meta;

  return (
    <MenuRow
      // LANGUAGE's yellow square, as the web menu's rows mark their area.
      mark={<View style={styles.dot} />}
      name={t("account.menu.language")}
      value={
        <LangText
          t={langText(target, target.nativeName)}
          numberOfLines={1}
          style={menuStyles.langValue}
        />
      }
      label={`${t("account.menu.language")}: ${target.name}`}
      onPress={onPress}
    />
  );
}

/** ACCOUNT: the account page, with the username, sign-in methods and DELETE ACCOUNT. */
export function AccountRow({ onPress }: { onPress: () => void }) {
  const t = useTranslations();

  return (
    <MenuRow
      mark={
        <View>
          <PixelArt rows={PERSON_ROWS} px={2} color={colors.ink} />
          <View style={styles.face}>
            <PixelArt rows={FACE_ROWS} px={2} color={colors.player} />
          </View>
        </View>
      }
      name={t("account.menu.account")}
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  // Every row's mark in one column as wide as SOUND's speaker (9 pixels of 3), so the names line up.
  mark: { alignItems: "center", width: 27 },
  dot: { width: 12, height: 12, backgroundColor: colors.accent },
  face: { position: "absolute", top: 0, left: 0 },
  count: {
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 1,
    color: colors.badInk,
  },
  value: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.softInk,
  },
  done: { backgroundColor: colors.track },
  doneName: { color: colors.muted },
  doneValue: { flexDirection: "row", alignItems: "center", gap: 6 },
  doneText: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.goodInk,
  },
});
