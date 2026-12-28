import { DIFFICULTIES } from "@fluency-arcade/core/config/game";
import type { TierCoverage } from "@fluency-arcade/core/features/progress-page/packCoverage";
import { tierName } from "@fluency-arcade/core/features/wordbook/filterNames";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useScreenSize } from "@/lib/useScreenSize";
import { colors, fonts } from "@/theme/theme";

import { progressStyles as p } from "./progressStyles";
import { Ring } from "./Ring";

/** Under this window width a tier's name takes a smaller step, so the longest (DIFFICILE) fits a third of the card. */
const NARROW = 375;

const share = (n: number, size: number) =>
  size > 0 ? Math.round((100 * n) / size) : 0;

/** One difficulty: its ring (SEEN outside, SOLID inside) with the seen share and SOLID's in it, its name and its items under. */
function Tier({
  name,
  tier,
}: {
  name: string;
  /** Null while loading. */
  tier: TierCoverage | null;
}) {
  const t = useTranslations();
  const narrow = useScreenSize().width < NARROW;

  return (
    <View style={styles.tier}>
      {/* The web's 118px ring, at most 96 on a phone and narrower when three don't fit. */}
      <Ring
        size={118}
        thick={0.1}
        shares={
          tier
            ? [
                tier.seen / Math.max(1, tier.size),
                tier.solid / Math.max(1, tier.size),
              ]
            : [null, null]
        }
        label={
          tier &&
          t("progressPage.coverage.aria", {
            tier: name,
            seen: tier.seen,
            size: tier.size,
            solid: tier.solid,
          })
        }
        style={styles.ring}
      >
        {tier ? (
          <>
            <Text numberOfLines={1} style={styles.figure}>
              {t("progressPage.percent", { n: share(tier.seen, tier.size) })}
            </Text>
            <View style={styles.under}>
              <Text numberOfLines={1} style={p.under}>
                {t("progressPage.percent", {
                  n: share(tier.solid, tier.size),
                })}
              </Text>
              <View style={styles.solidSquare} />
            </View>
          </>
        ) : (
          <View style={[p.block, styles.figureBlock]} />
        )}
      </Ring>
      <Text numberOfLines={1} style={[p.name, narrow && styles.nameNarrow]}>
        {name}
      </Text>
      {tier ? (
        <Text style={styles.size}>
          {t("progressPage.count", { n: tier.size })}
        </Text>
      ) : (
        <View style={[p.block, styles.sizeBlock]} />
      )}
    </View>
  );
}

/** The key's swatch: SOLID's ink, SEEN's teal. */
function Swatch({ seen, label }: { seen: boolean; label: string }) {
  return (
    <View style={styles.keyItem}>
      <View style={[styles.swatch, seen && styles.swatchSeen]} />
      <Text style={styles.keyText}>{label}</Text>
    </View>
  );
}

/**
 * PACK COVERAGE (round 73, option B; the web's `CoverageCard`): a ring per
 * difficulty, three across, the share of its items seen (answered at least
 * once) as the outer teal arc and the share SOLID now as the inner ink
 * one, with the SOLID / SEEN key on the name line. It is always now,
 * whatever the window. While loading (`coverage` null) the rings are
 * tracks and the figures flat blocks.
 */
export function CoverageCard({
  coverage,
}: {
  coverage: TierCoverage[] | null;
}) {
  const t = useTranslations();
  const tiers =
    coverage?.map((c) => ({ name: tierName(c.tier, t), tier: c })) ??
    DIFFICULTIES.map((d) => ({
      name: t(`difficulty.names.${d}`),
      tier: null,
    }));

  return (
    <View style={p.card}>
      <View style={styles.head}>
        <Text accessibilityRole="header" style={p.name}>
          {t("progressPage.coverage.name")}
        </Text>
        <View aria-hidden style={styles.key}>
          <Swatch seen={false} label={t("progressPage.names.solid")} />
          <Swatch seen label={t("progressPage.names.seen")} />
        </View>
      </View>
      <View style={styles.tiers}>
        {tiers.map(({ name, tier }) => (
          <Tier key={name} name={name} tier={tier} />
        ))}
      </View>
    </View>
  );
}

/** The size line's height, which its loading block takes. */
const SIZE_LINE = 14;

const styles = StyleSheet.create({
  head: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  key: { flexDirection: "row", gap: 12 },
  keyItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  keyText: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.ink,
  },
  swatch: {
    width: 12,
    height: 12,
    backgroundColor: colors.ink,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  swatchSeen: { backgroundColor: colors.player },
  tiers: { flexDirection: "row", gap: 4 },
  tier: { flex: 1, minWidth: 0, alignItems: "center", gap: 6 },
  ring: { width: "100%", maxWidth: 96 },
  figure: {
    fontFamily: fonts.pixelBold,
    fontSize: 19,
    lineHeight: 19,
    color: colors.ink,
  },
  under: { flexDirection: "row", alignItems: "center", gap: 4 },
  solidSquare: { width: 6, height: 6, backgroundColor: colors.ink },
  figureBlock: { width: 30, height: 16 },
  size: {
    fontFamily: fonts.pixel,
    fontSize: 12,
    lineHeight: SIZE_LINE,
    letterSpacing: 1,
    color: colors.muted,
  },
  sizeBlock: { width: 30, height: SIZE_LINE },
  nameNarrow: { fontSize: 12, letterSpacing: 1 },
});
