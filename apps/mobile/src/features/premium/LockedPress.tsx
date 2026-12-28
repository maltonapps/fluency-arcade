import { useFocusEffect, useRouter } from "expo-router";
import type { ReactNode } from "react";
import {
  type Insets,
  Pressable,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useTranslations } from "use-intl";

import { useInFlight } from "@/lib/useInFlight";

/**
 * A part of the stats, or a premium story, a free account sees locked (the web's `LockedLink`):
 * all of it opens the premium screen, whose BACK returns to this one as it
 * was left.
 */
export function LockedPress({
  name,
  style,
  hitSlop,
  children,
}: {
  /** The part's name, read out with PREMIUM after it. */
  name: string;
  style?: StyleProp<ViewStyle>;
  hitSlop?: Insets;
  children: ReactNode;
}) {
  const t = useTranslations();
  const router = useRouter();
  // One screen a press: a double tap would push it twice.
  const opening = useInFlight<true>();

  // Back on this screen, it opens again.
  useFocusEffect(opening.stop);

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${name}, ${t("premium.title")}`}
      hitSlop={hitSlop}
      onPress={() => {
        if (opening.start(true)) {
          router.push("/premium");
        }
      }}
      style={style}
    >
      {children}
    </Pressable>
  );
}
