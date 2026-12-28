import {
  type MissedSet,
  studyMissedHref,
} from "@fluency-arcade/core/features/study/missedLink";
import { useRouter } from "expo-router";
import { type StyleProp, StyleSheet, type ViewStyle } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { BookArt } from "@/features/wordbook/BookArt";
import { useWide } from "@/lib/WideScreen";
import { colors } from "@/theme/theme";

/**
 * A game over's STUDY MISSED (N) (#966, round 70 option A · Teal twin, as
 * the web's): study mode on the words the run missed (`missedStudyIds`),
 * START's own pixel button filled teal, the book before the label. The
 * screen's `style` sets its size. Nothing when the run missed none.
 */
export function StudyMissedButton({
  missed,
  style,
}: {
  missed: MissedSet;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTranslations();
  const router = useRouter();
  const wide = useWide() !== null;
  const n = missed.itemIds.length;

  return (
    n > 0 && (
      <PixelButton
        label={t("studyMissed", { n })}
        icon={<BookArt px={2} color={colors.ink} />}
        onPress={() =>
          router.push(studyMissedHref(missed.itemIds, missed.from))
        }
        style={[styles.button, wide && styles.wideButton, style]}
        labelStyle={[styles.label, wide && styles.wideLabel]}
      />
    )
  );
}

const styles = StyleSheet.create({
  button: { gap: 9, paddingHorizontal: 12, backgroundColor: colors.player },
  label: { fontSize: 14, letterSpacing: 1 },
  // The website's from 600 up.
  wideButton: { paddingHorizontal: 14 },
  wideLabel: { fontSize: 15, letterSpacing: 1.5 },
});
