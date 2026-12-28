import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { SwitchRow, switchRowStyles } from "@/components/ui/SwitchRow";
import { accountStyles } from "@/features/account/accountStyles";
import { LockedPress } from "@/features/premium/LockedPress";
import { LockIcon } from "@/features/premium/LockIcon";
import { SLOP_44 } from "@/lib/tapSlop";

import { useOfflinePlay } from "./useOfflinePlay";

/**
 * The account page's OFFLINE PLAY (#1472), shown while premium is on sale:
 * turning it on saves the account's progress on this phone, and the switch
 * shows on only once all of it is saved. A free account sees premium's lock
 * in the switch's place, which opens the premium screen.
 */
export function OfflinePlayRow({ locked }: { locked: boolean }) {
  const t = useTranslations();
  const { on, busy, failed, change } = useOfflinePlay();
  const name = t("premium.features.offlinePlay.name");

  if (locked) {
    return (
      <>
        <View style={accountStyles.rule} />
        <LockedPress
          name={name}
          style={switchRowStyles.row}
          hitSlop={{ top: SLOP_44, bottom: SLOP_44 }}
        >
          <Text style={switchRowStyles.name}>{name}</Text>
          <LockIcon />
        </LockedPress>
      </>
    );
  }

  return (
    <>
      <View style={accountStyles.rule} />
      <View style={styles.withFailure}>
        <SwitchRow name={name} value={on} disabled={busy} onChange={change} />
        {failed && (
          <Text accessibilityRole="alert" style={accountStyles.failure}>
            {t("account.offlinePlayFailed")}
          </Text>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({ withFailure: { gap: 8 } });
