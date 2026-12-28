import { type StyleProp, StyleSheet, type ViewStyle } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { useKey } from "@/lib/useKey";
import { useWide } from "@/lib/WideScreen";

/** A page's BACK: `<` alone on a phone, with its word on a desktop layout, as on the website. In a browser Escape is BACK too, unless a dialog is open (it closes that) or the player is typing. `label` is what it is read out as. */
export function PageBack({
  onPress,
  label,
  disabled = false,
  style,
}: {
  onPress: () => void;
  label?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTranslations();
  const wide = useWide();

  useKey("Escape", onPress, !disabled);

  return (
    <PixelButton
      variant="quiet"
      label={wide ? `< ${t("nav.back")}` : "<"}
      accessibilityLabel={label ?? t("nav.backAria")}
      disabled={disabled}
      onPress={onPress}
      style={[style, wide && styles.wide]}
      labelStyle={wide && styles.wideLabel}
    />
  );
}

const styles = StyleSheet.create({
  wide: { width: "auto", minWidth: 44, paddingHorizontal: 14 },
  wideLabel: { letterSpacing: 1 },
});
