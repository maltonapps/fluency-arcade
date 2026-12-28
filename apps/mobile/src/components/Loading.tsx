import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

/** The room under a screen's bar while what it shows is read: screen readers hear LOADING. */
export function Loading() {
  const t = useTranslations();

  return (
    <View
      accessible
      accessibilityLabel={t("nav.loading")}
      accessibilityState={{ busy: true }}
      style={styles.fill}
    />
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
