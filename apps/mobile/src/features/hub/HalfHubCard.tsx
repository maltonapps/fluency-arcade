import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { LockIcon } from "@/features/premium/LockIcon";
import { BORDER, colors, fonts, pixelShadow, wideShadow } from "@/theme/theme";

import { CardIcon } from "./CardIcon";
import { type CardProps, CardShell } from "./CardShell";
import { CHEVRON_ROWS } from "./HubCard";
import { NAME_TRACK } from "./hubSizes";
import { useHubSizes } from "./useHubSizes";

/**
 * One of a pair of the hub's half-size cards (#1416, round 79, option F;
 * DAILY and TRAINING, #1463): the icon and the chevron on top, the name under
 * them on one line, smaller when the card is too narrow for it. The same
 * colours, badge and press as `HubCard`. `locked` has the padlock in the
 * chevron's place. On a desktop, the website's sizes.
 */
export function HalfHubCard({
  icon,
  name,
  edge,
  dim = false,
  locked = false,
  ...shell
}: CardProps & { locked?: boolean }) {
  const t = useTranslations();
  const half = useHubSizes()?.half;
  const ink = dim ? colors.line : colors.board;

  return (
    <CardShell
      {...shell}
      label={locked ? `${name}, ${t("training.locked")}` : name}
      edge={edge}
      dim={dim}
      style={[
        styles.card,
        { borderColor: edge, boxShadow: pixelShadow(8, edge) },
        half && [
          { paddingVertical: half.padding, paddingHorizontal: 22 },
          wideShadow(10, edge),
        ],
      ]}
    >
      <View style={styles.top}>
        {half ? <CardIcon width={half.icon}>{icon}</CardIcon> : icon}
        {locked ? (
          <LockIcon px={3.5} color={colors.line} />
        ) : (
          <PixelArt rows={CHEVRON_ROWS} px={half ? 5 : 4} color={ink} />
        )}
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[
          styles.name,
          { color: ink },
          half && {
            fontSize: half.name,
            letterSpacing: half.name * NAME_TRACK,
          },
        ]}
      >
        {name}
      </Text>
    </CardShell>
  );
}

const styles = StyleSheet.create({
  // An equal share of the pair's row, whatever the names' lengths.
  card: {
    flex: 1,
    justifyContent: "space-between",
    padding: 14,
    backgroundColor: colors.tile,
    borderWidth: BORDER,
  },
  top: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  name: {
    fontFamily: fonts.pixelBold,
    fontSize: 17,
    letterSpacing: 1,
  },
});
