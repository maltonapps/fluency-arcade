import {
  canUnlink,
  linkedMethods,
  PROVIDERS,
  type SignInMethod,
} from "@fluency-arcade/core/features/account/providers";
import { useQuery } from "@tanstack/react-query";
import { Platform, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors, fonts } from "@/theme/theme";

import { accountsQuery } from "./accountQueries";
import {
  FailureLine,
  Linked,
  LoadFailedLine,
  MethodButton,
  MethodRow,
} from "./MethodRows";
import { GOOGLE_IOS_CLIENT_ID } from "./nativeSignIn";
import { unanswered } from "./readLimit";
import { nativeProviders } from "./signInButtons";
import { useMethodActions } from "./useMethodActions";

/** The providers this device links through their native sheet. */
const NATIVE = nativeProviders(
  Platform.OS === "ios" ? "ios" : "android",
  GOOGLE_IOS_CLIENT_ID !== "",
);

/**
 * The account page's SIGN-IN METHODS (the web's `SignInMethods`): one row
 * per provider, LINKED with UNLINK (left out on the last method, so the
 * account keeps a way in), or LINK where this device has the provider's
 * native sheet; then EMAIL with the address once the account has a
 * password. Names only: the app has no provider marks. Until the linked
 * methods are read, the rows show their names alone; if the read fails, a
 * line under them says so, with TRY AGAIN.
 */
export function SignInMethods({ email }: { email: string }) {
  const t = useTranslations();
  const {
    data: accounts,
    refetch,
    isError,
    isPaused,
  } = useQuery(accountsQuery);
  const { busy, failed, link, unlink } = useMethodActions();
  const linked = accounts
    ? linkedMethods(accounts.map((a) => a.providerId))
    : [];

  /** LINKED, with UNLINK unless it is the last method. */
  const linkedEnd = (method: SignInMethod) => {
    const row = accounts?.find((a) => a.providerId === method);

    return (
      <>
        <Linked />
        {row && canUnlink(linked, method) && (
          <MethodButton
            action="unlink"
            method={method}
            disabled={busy != null}
            onPress={() => void unlink(method, row.id)}
          />
        )}
      </>
    );
  };

  /** A provider's end of its row: LINKED, or LINK through its native sheet. */
  const providerEnd = (provider: (typeof PROVIDERS)[number]) => {
    const native = NATIVE.find((n) => n === provider);

    if (linked.includes(provider)) {
      return linkedEnd(provider);
    }

    return (
      native && (
        <MethodButton
          action="link"
          method={native}
          disabled={busy != null}
          onPress={() => void link(native)}
        />
      )
    );
  };

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.label}>
        {t("account.signInMethods")}
      </Text>
      <View>
        {PROVIDERS.map((provider, i) => (
          <MethodRow
            key={provider}
            name={t(`account.providers.${provider}`).toUpperCase()}
            first={i === 0}
          >
            {accounts && providerEnd(provider)}
          </MethodRow>
        ))}
        {linked.includes("credential") && (
          <MethodRow
            name={t("account.emailMethod")}
            detail={email}
            first={false}
          >
            {linkedEnd("credential")}
          </MethodRow>
        )}
      </View>
      {!accounts && unanswered({ isError, isPaused }) && (
        <LoadFailedLine onRetry={() => void refetch()} />
      )}
      {failed && <FailureLine failed={failed} />}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 8 },
  label: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 3,
    color: colors.muted,
  },
});
