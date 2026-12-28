import {
  type Label,
  LABELS,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { ShownGroup } from "@fluency-arcade/core/features/wordbook/shownGroups";
import type { GroupedEntry } from "@fluency-arcade/core/features/wordbook/wordbook";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import { SLOP_44 } from "@/lib/tapSlop";
import { colors, fonts } from "@/theme/theme";

import { LABEL_COLOR, LabelMeter } from "./LabelMeter";
import type { GroupJump } from "./useGroupJump";
import { DOWN_ROWS, UP_ROWS, WordbookRow } from "./WordbookRow";

/**
 * The list (board Wb52List): one group per label, DUE, LEARNING, NEW then
 * SOLID, each hiding while it has no rows (no matches, while filtered). One
 * row is open at a time.
 */
export function Groups({
  pack,
  groups,
  at,
  groupRef,
  onMore,
}: {
  pack: LanguagePack;
  groups: Record<Label, ShownGroup<GroupedEntry>>;
  /** When the labels were worked out, for the comes-back line. */
  at: Date;
  /** Where a PROGRESS count jumps to: each group's view. */
  groupRef: GroupJump["groupRef"];
  onMore: (label: Label) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <View style={styles.groups}>
      {LABELS.map((label) =>
        (groups[label].matched ?? groups[label].total) > 0 ? (
          <Group
            key={label}
            label={label}
            group={groups[label]}
            viewRef={groupRef(label)}
            onMore={() => onMore(label)}
          >
            {groups[label].rows.map((e) => (
              <WordbookRow
                key={e.itemId}
                pack={pack}
                entry={e}
                at={at}
                open={open === e.itemId}
                onToggle={() => {
                  setOpen(open === e.itemId ? null : e.itemId);
                }}
              />
            ))}
          </Group>
        ) : null,
      )}
    </View>
  );
}

/**
 * One label's group: its header, which folds it (open at first), its rows
 * (`children`), and SHOW 20 MORE while it has more.
 */
function Group({
  label,
  group,
  viewRef,
  onMore,
  children,
}: {
  label: Label;
  group: ShownGroup<GroupedEntry>;
  viewRef: ReturnType<GroupJump["groupRef"]>;
  onMore: () => void;
  children: React.ReactNode;
}) {
  const t = useTranslations();
  const [unfolded, setUnfolded] = useState(true);
  const name = t(`wordbook.labels.${label}`);
  const { matched, total } = group;
  const count =
    matched === null
      ? String(total)
      : t("wordbook.filteredCount", { n: matched, total });
  const countAria =
    matched === null
      ? t("wordbook.groupCountAria", { n: total })
      : t("wordbook.groupFilteredAria", { n: matched, total });

  return (
    <View ref={viewRef} style={styles.group}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${countAria}`}
        aria-expanded={unfolded}
        onPress={() => setUnfolded(!unfolded)}
        style={[styles.head, { backgroundColor: LABEL_COLOR[label] }]}
      >
        <LabelMeter label={label} size={8} />
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.count}>{count}</Text>
        <View style={styles.chevron}>
          <PixelArt
            rows={unfolded ? UP_ROWS : DOWN_ROWS}
            px={2}
            color={colors.ink}
          />
        </View>
      </Pressable>
      {unfolded && (
        <>
          {children}
          {group.more > 0 && (
            <View style={styles.more}>
              <Pressable
                accessibilityRole="button"
                hitSlop={SLOP_44}
                onPress={onMore}
                style={styles.moreButton}
              >
                <Text style={styles.moreLabel}>
                  {t("wordbook.showMore", { n: group.more })}
                </Text>
              </Pressable>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  groups: { marginTop: 12, borderTopWidth: 3, borderColor: colors.ink },
  group: { borderBottomWidth: 3, borderColor: colors.ink },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  name: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 2,
    color: colors.ink,
  },
  count: {
    flex: 1,
    fontFamily: fonts.pixel,
    fontSize: 16,
    letterSpacing: 1,
    color: colors.ink,
  },
  chevron: { alignItems: "center", justifyContent: "center", width: 28 },
  more: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 3,
    borderColor: colors.track,
  },
  moreButton: {
    alignSelf: "flex-start",
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  moreLabel: {
    fontFamily: fonts.pixel,
    fontSize: 13,
    letterSpacing: 2,
    color: colors.ink,
  },
});
