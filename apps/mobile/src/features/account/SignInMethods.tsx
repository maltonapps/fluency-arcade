import {
  canUnlink,
  linkedMethods,
  PROVIDERS,
  type SignInMethod,
} from "@fluency-arcade/core/features/account/providers";
import { useQuery } from "@tanstack/react-query";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { accountsQuery } from "./accountQueries";
import {
  FailureLine,
  Linked,
  LoadFailedLine,
  MethodButton,
  MethodRow,
} from "./MethodRows";
import { LINKABLE } from "./providerSignIn";
import { unanswered } from "./readLimit";
import { useMethodActions } from "./useMethodActions";

/** The account the page shows, which LINK and UNLINK are for. */
type ShownAccount = { id: string; email: string };

/**
 * The account page's SIGN-IN METHODS (the web's `SignInMethods`): one row
 * per provider, LINKED with UNLINK (left out on the last method, so the
 * account keeps a way in), or LINK where this device can link it
 * (`LINKABLE`); then EMAIL with the address once the account has a
 * password. A desktop layout has each one's mark. Until the linked
 * methods are read, the rows show their names alone; if the read fails, a
 * line under them says so, with TRY AGAIN.
 */
export function SignInMethods({ account }: { account: ShownAccount }) {
  const t = useTranslations();
  const {
    data: accounts,
    refetch,
    isError,
    isPaused,
  } = useQuery(accountsQuery);
  const { busy, failed, link, unlink } = useMethodActions(account.id);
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

  /** A provider's end of its row: LINKED, or LINK where this device can. */
  const providerEnd = (provider: (typeof PROVIDERS)[number]) => {
    if (linked.includes(provider)) {
      return linkedEnd(provider);
    }

    return (
      LINKABLE.includes(provider) && (
        <MethodButton
          action="link"
          method={provider}
          disabled={busy != null}
          onPress={() => void link(provider)}
        />
      )
    );
  };

  return (
    <View style={styles.section}>
      <Text
        accessibilityRole="header"
        style={[styles.label, useWide() && styles.wideLabel]}
      >
        {t("account.signInMethods")}
      </Text>
      <View>
        {PROVIDERS.map((provider, i) => (
          <MethodRow
            key={provider}
            method={provider}
            name={t(`account.providers.${provider}`).toUpperCase()}
            first={i === 0}
          >
            {accounts && providerEnd(provider)}
          </MethodRow>
        ))}
        {linked.includes("credential") && (
          <MethodRow
            method="credential"
            name={t("account.emailMethod")}
            detail={account.email}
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
  wideLabel: { fontSize: 10.4 },
});
