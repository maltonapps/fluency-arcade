import type { ProviderId } from "@fluency-arcade/core/features/account/providers";
import * as AppleAuthentication from "expo-apple-authentication";
import type { ComponentRef, Ref } from "react";
import { StyleSheet, type View } from "react-native";

import { BRAND_BUTTON, BrandButton } from "./BrandButton";

/**
 * One provider's button: Apple's own on iPhone, where it signs in natively,
 * and otherwise one drawn in the brand's style (`BrandButton`), which signs in
 * natively or opens the provider's page in the browser sheet.
 */
export function ProviderButton({
  ref,
  provider,
  native,
  disabled,
  onChoose,
}: {
  ref?: Ref<ComponentRef<typeof View>>;
  provider: ProviderId;
  native: boolean;
  disabled: boolean;
  onChoose: () => void;
}) {
  if (native && provider === "apple") {
    return (
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
        cornerRadius={BRAND_BUTTON.cornerRadius}
        style={styles.apple}
        onPress={onChoose}
      />
    );
  }

  return (
    <BrandButton
      ref={ref}
      provider={provider}
      disabled={disabled}
      onPress={onChoose}
    />
  );
}

const styles = StyleSheet.create({
  apple: { height: BRAND_BUTTON.height },
});
