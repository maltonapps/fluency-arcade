import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { SLOP_44 } from "@/lib/tapSlop";
import { useWide } from "@/lib/WideScreen";

import { accountStyles } from "./accountStyles";

/** CANCEL in one of the account's dialogs. */
export function DialogCancel({
  of,
  disabled,
  onPress,
}: {
  of: "username" | "delete" | "playerLang";
  disabled: boolean;
  onPress: () => void;
}) {
  const t = useTranslations();
  const wide = useWide();

  return (
    <PixelButton
      variant="quiet"
      label={t(`account.${of}.cancel`)}
      disabled={disabled}
      onPress={onPress}
      style={[accountStyles.outlined, wide && accountStyles.wideButton]}
      hoverStyle={accountStyles.outlinedHover}
      hitSlop={SLOP_44}
      labelStyle={[
        accountStyles.outlinedLabel,
        wide && accountStyles.wideButtonLabel,
      ]}
    />
  );
}
