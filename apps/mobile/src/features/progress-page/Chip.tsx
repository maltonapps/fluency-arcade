import { changeChip } from "@fluency-arcade/core/features/progress-page/changeChip";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { progressStyles as p } from "./progressStyles";

const TONE = {
  good: [p.good, p.goodText],
  bad: [p.bad, p.badText],
  flat: [p.flat, p.flatText],
} as const;

/**
 * A change chip (round 73, option B; the web's `Chip`): ▲ or ▼ and the
 * size of the change, green when it is good and red when it is bad; the
 * dash when there is no change to show. `aria` reads the change out in
 * words.
 */
export function Chip({
  n,
  lowerIsBetter = false,
  unit,
  aria,
}: {
  /** The change; null for none to show. */
  n: number | null;
  /** SPEED and TOO SLOW, where going down is good. */
  lowerIsBetter?: boolean;
  /** The change's size with its unit ("27", "6%", "0.3s"). */
  unit: (n: number) => string;
  aria: string | null;
}) {
  const t = useTranslations();
  const chip = n === null ? null : changeChip(n, lowerIsBetter);
  const [box, ink] = TONE[chip?.tone ?? "flat"];

  return (
    <View
      accessible={aria !== null}
      accessibilityLabel={aria ?? undefined}
      style={[p.chip, box]}
    >
      <Text numberOfLines={1} style={[p.chipText, ink]}>
        {chip === null
          ? t("progressPage.noChange")
          : t("progressPage.chip", { dir: chip.dir, n: unit(chip.n) })}
      </Text>
    </View>
  );
}

/** FIRST WEEK, in a chip's place: two lines where one doesn't fit the medal (PREMIÈRE SEMAINE on a phone). */
export function FirstWeekTag() {
  const t = useTranslations();

  return (
    <View style={[p.chip, p.tag]}>
      <Text numberOfLines={2} style={[p.chipText, p.tagText]}>
        {t("progressPage.firstWeek")}
      </Text>
    </View>
  );
}

/**
 * A medal's chip, its loading block or FIRST WEEK, over FIRST WEEK's room
 * held unseen, so every medal's chip line is as tall in every state and
 * the page doesn't move when a first week's figures arrive.
 */
export function ChipSlot({ children }: { children: ReactNode }) {
  return (
    <View style={styles.slot}>
      <View aria-hidden style={styles.unseen}>
        <FirstWeekTag />
      </View>
      <View style={[StyleSheet.absoluteFill, styles.over]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { alignSelf: "stretch", alignItems: "center" },
  unseen: { maxWidth: "100%", opacity: 0 },
  over: { alignItems: "center", justifyContent: "center" },
});
