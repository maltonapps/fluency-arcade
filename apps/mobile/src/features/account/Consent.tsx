import { StyleSheet, Text } from "react-native";
import { useTranslations } from "use-intl";

import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { LegalLink } from "./LegalLink";

/** The consent line under the providers, with the Terms and the Privacy Policy linked. */
export function Consent() {
  const t = useTranslations();
  const wide = useWide();
  const link = [styles.link, wide && styles.wideLink];

  return (
    <Text style={[styles.consent, wide && styles.wideConsent]}>
      {t.rich("legal.consent", {
        terms: (chunks) => (
          <LegalLink path="/terms" style={link}>
            {chunks}
          </LegalLink>
        ),
        privacy: (chunks) => (
          <LegalLink path="/privacy" style={link}>
            {chunks}
          </LegalLink>
        ),
      })}
    </Text>
  );
}

const styles = StyleSheet.create({
  consent: { fontFamily: fonts.words, fontSize: 14, color: colors.line },
  link: { color: colors.player, textDecorationLine: "underline" },
  wideConsent: { color: colors.muted, textAlign: "center" },
  wideLink: { color: colors.muted },
});
