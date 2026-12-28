import * as Sentry from "@sentry/react-native";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { MenuRow } from "@/features/account/MenuRow";
import { colors } from "@/theme/theme";

/** The web's 7 × 6 envelope (`EnvelopeIcon`): its outline, and the paper in the accent colour. */
const ENVELOPE_ROWS = [
  "1111111",
  "1100011",
  "1010101",
  "1001001",
  "1000001",
  "1111111",
] as const;
const PAPER_ROWS = [
  "0000000",
  "0011100",
  "0101010",
  "0110110",
  "0111110",
  "0000000",
] as const;

/**
 * SEND FEEDBACK: closes the menu and opens Sentry's feedback form (the web's
 * `FeedbackRow`). Not there without a DSN, when Sentry is off and would send
 * nothing (a development build).
 */
export function FeedbackRow({ onClose }: { onClose: () => void }) {
  const t = useTranslations();

  if (!Sentry.getClient()?.getDsn()) {
    return null;
  }

  return (
    <MenuRow
      mark={
        <View>
          <PixelArt rows={ENVELOPE_ROWS} px={2} color={colors.ink} />
          <View style={styles.paper}>
            <PixelArt rows={PAPER_ROWS} px={2} color={colors.accent} />
          </View>
        </View>
      }
      name={t("account.menu.feedback")}
      onPress={() => {
        onClose();
        Sentry.showFeedbackForm();
      }}
    />
  );
}

const styles = StyleSheet.create({
  paper: { position: "absolute", top: 0, left: 0 },
});
