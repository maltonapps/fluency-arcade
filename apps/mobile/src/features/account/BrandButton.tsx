import { type ProviderId } from "@fluency-arcade/core/features/account/providers";
import type { ComponentRef, Ref } from "react";
import { Image, Pressable, StyleSheet, Text, type View } from "react-native";
import { useTranslations } from "use-intl";

import apple from "../../../assets/brand/sign-in/apple.png";
import google from "../../../assets/brand/sign-in/google.png";

/** Every provider button's height and corners, Apple's native one included. */
export const BRAND_BUTTON = { height: 48, cornerRadius: 6 };

/**
 * Each brand's look: Apple's black button with its white logo (Apple's Human
 * Interface Guidelines), and Google's blue one with the G on its white tile
 * (Google's Sign-In branding guidelines), both from the brands' own artwork.
 * Apple's logo-only art has its black square made transparent, so a dimmed
 * button shows no square behind the logo, and keeps its padding: the margins
 * take it off and move the logo onto the text's centre line, as on Apple's
 * native button.
 */
const BRANDS = {
  apple: {
    logo: apple,
    logoSize: 44,
    logoMargin: { marginHorizontal: -14, marginTop: 6 },
    background: "#000000",
  },
  google: { logo: google, logoSize: 40, logoMargin: {}, background: "#4285F4" },
} as const;

/**
 * A "Sign in with Apple" or "Sign in with Google" button drawn by the app,
 * logo and text centred together, where the brand's own native button can't
 * be used: Google's has no centred text on iPhone and Apple's doesn't exist on
 * Android. Brand rules set its look, so it is not in pixel style and its text
 * is the system font, as both brands ask.
 */
export function BrandButton({
  ref,
  provider,
  disabled,
  onPress,
}: {
  ref?: Ref<ComponentRef<typeof View>>;
  provider: ProviderId;
  disabled: boolean;
  onPress: () => void;
}) {
  const t = useTranslations();
  const { logo, logoSize, logoMargin, background } = BRANDS[provider];
  const label = t("account.signInWith", {
    provider: t(`account.providers.${provider}`),
  });

  return (
    <Pressable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: background },
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      <Image
        source={logo}
        style={[{ width: logoSize, height: logoSize }, logoMargin]}
        accessibilityIgnoresInvertColors
      />
      <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: BRAND_BUTTON.height,
    borderRadius: BRAND_BUTTON.cornerRadius,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 12,
  },
  dimmed: { opacity: 0.7 },
  label: {
    flexShrink: 1,
    fontSize: 17,
    fontWeight: "500",
    color: "#FFFFFF",
  },
});
