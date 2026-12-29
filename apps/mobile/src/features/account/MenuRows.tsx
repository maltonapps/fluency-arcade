import { langText } from "@fluency-arcade/core/game/types";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { useQuery } from "@tanstack/react-query";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelArt } from "@/components/ui/PixelArt";
import { BookArt } from "@/features/wordbook/BookArt";
import { wordbookQuery } from "@/features/wordbook/wordbookQueries";
import { colors, fonts } from "@/theme/theme";

import { MenuRow } from "./MenuRow";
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
  dot: { width: 12, height: 12, backgroundColor: colors.accent },
  face: { position: "absolute", top: 0, left: 0 },
  count: {
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 1,
    color: colors.badInk,
  },
});
