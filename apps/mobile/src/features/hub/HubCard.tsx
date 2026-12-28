import { StyleSheet, Text, View } from "react-native";

import { PixelArt } from "@/components/ui/PixelArt";
import { BORDER, colors, fonts, pixelShadow, wideShadow } from "@/theme/theme";

import { CardIcon } from "./CardIcon";
import { type CardProps, CardShell } from "./CardShell";
import { NAME_TRACK } from "./hubSizes";
import { useHubSizes } from "./useHubSizes";

/** A card's 3 × 5 chevron: it opens an area. */
export const CHEVRON_ROWS = ["100", "010", "001", "010", "100"] as const;

/**
 * One of the hub's cards: its icon, its name and the chevron, there in
 * every state so the card never changes shape; no line under the name
 * (Matt, #823). `badge` is a small pixel label over the card's top edge
 * (the daily streak's DAY n), out of the card's layout so nothing moves when
 * it arrives. `light` is ARCADE's white card; the others are dark, edged in
 * `edge`, with a shadow in `shadow` (the edge's colour unless it says
 * otherwise). `dim` greys the name (today's daily is done). Without
 * `onPress` the card opens nothing; `still` is a frame still loading, kept
 * from screen readers. The icon sits at the left of a slot as wide as the
 * widest hub icon, so every card's name starts at the same x (the web's
 * `.cardIcon`, #1117). The name stays on one line, smaller when the row is
 * too narrow for it (S'ENTRAÎNER broke after its ninth letter on a 320dp
 * phone, #1344); the row gives it its width, so the fit is measured right.
 * On a desktop the picture is on top, the name at the bottom and the chevron
 * in the corner under it, or all in a big row on a tablet held upright.
 */
export function HubCard({
  icon,
  name,
  edge,
  shadow = edge,
  light = false,
  dim = false,
  across,
  ...shell
}: CardProps & {
  shadow?: string;
  light?: boolean;
  /** How many pixels wide the grid the picture is drawn on is, where it isn't 7 (`CardIcon`). */
  across?: number;
}) {
  const sizes = useHubSizes();
  const ink = light ? colors.ink : dim ? colors.line : colors.board;

  if (sizes) {
    const chevron = <PixelArt rows={CHEVRON_ROWS} px={5} color={ink} />;

    return (
      // An equal share of the hub, whatever the card's own padding.
      <View style={[styles.column, sizes.rows && styles.row]}>
        <CardShell
          {...shell}
          label={name}
          edge={edge}
          dim={dim}
          hover={light ? colors.track : undefined}
          style={[
            styles.wide,
            sizes.rows && styles.wideRow,
            light && styles.light,
            { borderColor: edge },
            wideShadow(10, shadow),
          ]}
        >
          <CardIcon width={sizes.icon} across={across}>
            {icon}
          </CardIcon>
          <Text
            numberOfLines={1}
            style={[
              styles.wideName,
              sizes.rows && styles.wideRowName,
              {
                fontSize: sizes.name,
                letterSpacing: sizes.rows ? 4 : sizes.name * NAME_TRACK,
                color: ink,
              },
            ]}
          >
            {name}
          </Text>
          <View style={!sizes.rows && styles.corner}>{chevron}</View>
        </CardShell>
      </View>
    );
  }

  return (
    <CardShell
      {...shell}
      label={name}
      edge={edge}
      dim={dim}
      style={[
        styles.card,
        light && styles.light,
        { borderColor: edge, boxShadow: pixelShadow(8, shadow) },
      ]}
    >
      <View style={styles.icon}>{icon}</View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.name, { color: ink }]}
      >
        {name}
      </Text>
      <PixelArt rows={CHEVRON_ROWS} px={4} color={ink} />
    </CardShell>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    // On a tall phone the menu's cards share the spare height (round 77).
    flexGrow: 1,
    minHeight: 104,
    maxHeight: 140,
    paddingHorizontal: 20,
    paddingVertical: 18,
    backgroundColor: colors.tile,
    borderWidth: BORDER,
  },
  // The website's desktop card, a column of the hub.
  column: { flex: 1 },
  row: { maxHeight: 200 },
  wide: {
    flex: 1,
    paddingTop: 26,
    paddingHorizontal: 22,
    paddingBottom: 22,
    backgroundColor: colors.tile,
    borderWidth: BORDER,
  },
  // On a tablet held upright, a row.
  wideRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
    paddingVertical: 0,
  },
  wideName: { marginTop: "auto", fontFamily: fonts.pixelBold },
  wideRowName: { flex: 1, marginTop: 0 },
  corner: { alignSelf: "flex-end", marginTop: 24 },
  // 7 art columns at 6 px: the story, flame and book icons.
  icon: { width: 42, alignItems: "flex-start", justifyContent: "center" },
  light: { backgroundColor: colors.board },
  name: {
    flex: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 22,
    letterSpacing: 4,
  },
});
