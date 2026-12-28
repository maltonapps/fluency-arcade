import type { SignInMethod } from "@fluency-arcade/core/features/account/providers";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { SLOP_44 } from "@/lib/tapSlop";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { accountStyles } from "./accountStyles";
import { LinkedTick } from "./LinkedTick";
import { MethodMark } from "./MethodMark";
import type { MethodFailure } from "./useMethodActions";

/** A sign-in method's name inside a sentence. */
function useMethodName() {
  const t = useTranslations();

  return (method: SignInMethod) =>
    method === "credential"
      ? t("account.email.methodName")
      : t(`account.providers.${method}`);
}

/** One method's row: its mark on a desktop layout, its name (and a second line), then LINKED, UNLINK or LINK. */
export function MethodRow({
  method,
  name,
  detail,
  first,
  children,
}: {
  method: SignInMethod;
  name: string;
  detail?: string;
  first: boolean;
  children?: ReactNode;
}) {
  const wide = useWide();

  return (
    <View
      style={[styles.method, wide && styles.wideMethod, !first && styles.rule]}
    >
      {wide && <MethodMark method={method} />}
      <View style={styles.name}>
        <Text style={[styles.methodName, wide && styles.wideName]}>{name}</Text>
        {detail != null && (
          <Text
            numberOfLines={1}
            style={[styles.address, wide && styles.wideAddress]}
          >
            {detail}
          </Text>
        )}
      </View>
      {children}
    </View>
  );
}

/** LINKED, in green, with the web's tick. */
export function Linked() {
  const t = useTranslations();

  return (
    <View style={styles.linked}>
      <LinkedTick color={colors.goodInk} />
      <Text style={styles.linkedText}>{t("account.linked")}</Text>
    </View>
  );
}

/** A method's LINK or UNLINK, read out with the method's name. */
export function MethodButton({
  action,
  method,
  disabled,
  onPress,
}: {
  action: "link" | "unlink";
  method: SignInMethod;
  /** A method is being linked or unlinked. */
  disabled: boolean;
  onPress: () => void;
}) {
  const t = useTranslations();
  const provider = useMethodName()(method);
  const wide = useWide();
  // On the website LINK is as big as CHANGE.
  const size =
    action === "link"
      ? {
          button: accountStyles.wideChange,
          label: accountStyles.wideChangeLabel,
        }
      : {
          button: accountStyles.wideMethod,
          label: accountStyles.wideMethodLabel,
        };

  return (
    <PixelButton
      variant="quiet"
      label={action === "link" ? t("account.link") : t("account.unlink")}
      accessibilityLabel={
        action === "link"
          ? t("account.linkAria", { provider })
          : t("account.unlinkAria", { provider })
      }
      disabled={disabled}
      onPress={onPress}
      style={[accountStyles.outlined, wide && size.button]}
      hoverStyle={accountStyles.outlinedHover}
      hitSlop={SLOP_44}
      labelStyle={[accountStyles.outlinedLabel, wide && size.label]}
    />
  );
}

/** The line under the methods when the last LINK or UNLINK didn't work, with the web's texts. */
export function FailureLine({ failed }: { failed: MethodFailure }) {
  const t = useTranslations();
  const methodName = useMethodName();
  const provider = methodName(
    failed.action === "unlink" ? failed.method : failed.provider,
  );
  const line =
    failed.action === "unlink"
      ? failed.failure === "signInAgain"
        ? t("account.unlinkSignInAgain", { provider })
        : t("account.unlinkFailed", { provider })
      : failed.failure === "taken"
        ? t("account.linkTaken", { provider })
        : t("account.linkFailed", { provider });

  return (
    <Text accessibilityRole="alert" style={accountStyles.failure}>
      {line}
    </Text>
  );
}

/**
 * The linked methods didn't load (offline, say): the error page's line in
 * the failure box, and TRY AGAIN reads them again.
 */
export function LoadFailedLine({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations();

  return (
    <View accessibilityRole="alert" style={styles.loadFailed}>
      <Text style={accountStyles.failure}>{t("error.body")}</Text>
      <View style={accountStyles.actions}>
        <PixelButton
          variant="quiet"
          label={t("wordbook.retry")}
          onPress={onRetry}
          style={accountStyles.outlined}
          hoverStyle={accountStyles.outlinedHover}
          hitSlop={SLOP_44}
          labelStyle={accountStyles.outlinedLabel}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loadFailed: { gap: 12 },
  method: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 52,
  },
  wideMethod: { minHeight: 46.4 },
  rule: { borderTopWidth: 2, borderTopColor: colors.track },
  name: { flex: 1, flexShrink: 1 },
  methodName: {
    fontFamily: fonts.pixel,
    fontSize: 15,
    letterSpacing: 1,
    color: colors.ink,
  },
  wideName: { fontSize: 14.4 },
  wideAddress: { fontSize: 12 },
  address: { fontFamily: fonts.words, fontSize: 13, color: colors.muted },
  linked: { flexDirection: "row", alignItems: "center", gap: 6 },
  linkedText: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 1,
    color: colors.goodInk,
  },
});
