import type { ComponentProps, ComponentRef, Ref } from "react";
import {
  type StyleProp,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { onePress } from "@/lib/onePress";
import { useKey } from "@/lib/useKey";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

/** One rating, by its number key too on a desktop. */
export function Rate({
  ref,
  keyNumber,
  name,
  when,
  onRate,
  boxStyle,
  style,
  labelStyle,
  detailStyle,
}: Pick<
  ComponentProps<typeof PixelButton>,
  "style" | "labelStyle" | "detailStyle"
> & {
  ref?: Ref<ComponentRef<typeof View>>;
  keyNumber: number;
  name: string;
  when: string;
  onRate: () => void;
  /** Its place among the four: the button's own, or its number's and the button's on a desktop. */
  boxStyle: StyleProp<ViewStyle>;
}) {
  const t = useTranslations();
  const wide = useWide();
  const keyed = wide !== null;
  const button = (
    <PixelButton
      ref={ref}
      label={name}
      detail={when}
      accessibilityLabel={
        keyed
          ? t("study.rateAria", { rating: name, key: keyNumber, when })
          : `${name}, ${when}`
      }
      // FLIP was in its place: a double-click there doesn't rate the card too.
      onPress={onePress(onRate)}
      style={[!keyed && boxStyle, style]}
      labelStyle={labelStyle}
      detailStyle={detailStyle}
    />
  );

  useKey(String(keyNumber), onRate, keyed);

  return wide ? (
    <View style={boxStyle}>
      {button}
      <Text aria-hidden style={[styles.key, { fontSize: 12 / wide.s }]}>
        {keyNumber}
      </Text>
    </View>
  ) : (
    button
  );
}

const styles = StyleSheet.create({
  key: {
    position: "absolute",
    top: 7,
    left: 11,
    fontFamily: fonts.pixel,
    color: colors.ink,
    pointerEvents: "none",
  },
});
