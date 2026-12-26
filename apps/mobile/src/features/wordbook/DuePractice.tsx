import { PRACTICE_MIN_MISSED } from "@fluency-arcade/core/config/game";
import { dueHandOff } from "@fluency-arcade/core/features/study/studyOptions";
import {
  askableIn,
  type DueNow,
  duePractice,
  practiceMinutes,
  type PracticePick,
} from "@fluency-arcade/core/features/wordbook/dueToday";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { PixelButton } from "@/components/ui/PixelButton";
import { useSettings } from "@/features/settings/SettingsProvider";
import { colors, fonts, pixelShadow } from "@/theme/theme";

import { boardStyles } from "./boardStyles";
import { focusStyles } from "./focusStyles";

/** PRACTISE's 4 × 7 play mark, the web's. */
const PLAY_ROWS = [
  "1000",
  "1100",
  "1110",
  "1111",
  "1110",
  "1100",
  "1000",
] as const;

/**
 * DUE TODAY, as the web's: PRACTISE N DUE opens study mode on DUE
 * (`/study/session?deck=due`, #1094) in the direction counted
 * here, with about how long every DUE item takes (#1329) and the due tomorrow count under it.
 * Its count is what a practice duel over the DUE items (`duePractice`)
 * could ask. Under `PRACTICE_MIN_MISSED` items it can ask, it is a disabled
 * block with the counts; its name says why.
 */
export function DuePractice({
  pack,
  due,
  answerMs,
}: {
  pack: LanguagePack;
  due: DueNow;
  /** The account's average answer time. */
  answerMs: number;
}) {
  const t = useTranslations();

  return (
    <View style={focusStyles.due}>
      <Text accessibilityRole="header" style={boardStyles.caption}>
        {t("wordbook.focus.dueTitle")}
      </Text>
      <Practise
        due={due}
        pick={duePractice(due.items, (kind, ids) => askableIn(pack, kind, ids))}
        answerMs={answerMs}
      />
    </View>
  );
}

function Practise({
  due,
  pick,
  answerMs,
}: {
  due: DueNow;
  pick: PracticePick;
  answerMs: number;
}) {
  const t = useTranslations();
  const router = useRouter();
  const { setStudyDirection, setStudyBoth } = useSettings();
  const n = pick.itemIds.length;
  const { tomorrow } = due;

  if (n < PRACTICE_MIN_MISSED) {
    const values = { n, need: PRACTICE_MIN_MISSED, tomorrow };

    return (
      <View
        accessible
        accessibilityRole="button"
        accessibilityState={{ disabled: true }}
        accessibilityLabel={t("wordbook.focus.dueOffAria", values)}
        style={styles.dueOff}
      >
        <Text style={[styles.name, styles.offName]}>
          {t("wordbook.focus.practise")}
        </Text>
        <Text style={styles.offLine}>{t("wordbook.focus.dueOff", values)}</Text>
      </View>
    );
  }

  // For the count the button shows, everything due, not one session's items (#1329).
  const min = practiceMinutes(due.count, answerMs);

  return (
    <PixelButton
      label={t("wordbook.focus.practiseDue", { n: due.count })}
      detail={t("wordbook.focus.dueMeta", { min, tomorrow })}
      icon={<PixelArt rows={PLAY_ROWS} px={2} color={colors.ink} />}
      accessibilityLabel={t("wordbook.focus.practiseDueAria", {
        n: due.count,
        min,
        tomorrow,
      })}
      onPress={() => {
        // DUE's deck in study mode opens on BOTH, a drill in the way counted here.
        const handOff = dueHandOff(pick.kind);

        if (handOff.direction) {
          setStudyDirection(handOff.direction);
        }

        setStudyBoth(handOff.both);

        router.push({ pathname: "/study/session", params: { deck: "due" } });
      }}
      style={styles.practise}
      labelStyle={styles.name}
      detailStyle={styles.meta}
    />
  );
}

const styles = StyleSheet.create({
  // The wide gold button, its ink shadow the web's `.gold`.
  practise: {
    justifyContent: "flex-start",
    gap: 14,
    minHeight: 76,
    paddingHorizontal: 18,
    paddingVertical: 0,
    boxShadow: pixelShadow(4, colors.ink),
  },
  name: { fontSize: 18, letterSpacing: 2 },
  meta: { fontFamily: fonts.pixel, fontSize: 13, letterSpacing: 1 },
  // Too few to practise: a dashed block, not a button to press.
  dueOff: {
    justifyContent: "center",
    gap: 4,
    minHeight: 76,
    paddingHorizontal: 18,
    backgroundColor: colors.track,
    borderWidth: 4,
    borderStyle: "dashed",
    borderColor: colors.muted,
  },
  offName: { fontFamily: fonts.pixelBold, color: colors.muted },
  offLine: { fontFamily: fonts.words, fontSize: 16, color: colors.ink },
});
