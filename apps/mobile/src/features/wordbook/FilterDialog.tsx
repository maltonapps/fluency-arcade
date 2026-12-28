import {
  isFiltering,
  NO_FILTERS,
  type WordbookFilters,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import type { Topic } from "@fluency-arcade/core/packs/topics";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocale, useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { langProps } from "@/lib/langProps";
import { SLOP_44 } from "@/lib/tapSlop";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

import { FilterFields } from "./FilterFields";

/**
 * The filters, the web's phone dialog: the Game, Difficulty and Topic
 * filters, and CLEAR FILTERS while anything narrows the list. Each choice applies at once; × or the
 * device's back closes it. It opens with the platform's own fade (the web's
 * `drawerOpen` drops down; this dialog sits in the middle, not at the
 * bottom), and at once under Reduce Motion.
 */
export function FilterDialog({
  filters,
  onFilters,
  tiers,
  topics,
  onClose,
}: {
  filters: WordbookFilters;
  onFilters: (filters: WordbookFilters) => void;
  tiers: readonly number[];
  topics: readonly Topic[];
  onClose: () => void;
}) {
  const t = useTranslations();
  const lang = useLocale();
  const reduce = useReduceMotion();

  return (
    <Modal
      transparent
      animationType={reduce ? "none" : "fade"}
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={styles.dialog}
          accessibilityViewIsModal
          // The interface language, for VoiceOver (iOS only in React Native).
          {...langProps(lang)}
        >
          <View style={styles.head}>
            <Text accessibilityRole="header" style={styles.title}>
              {t("wordbook.filterTitle")}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("title.close")}
              onPress={onClose}
              style={styles.close}
            >
              <Text style={styles.closeMark}>×</Text>
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={styles.body}>
            <FilterFields
              filters={filters}
              onFilters={onFilters}
              tiers={tiers}
              topics={topics}
            />
            {isFiltering(filters) && (
              <PixelButton
                variant="quiet"
                label={t("wordbook.clearFilters")}
                onPress={() => {
                  onFilters(NO_FILTERS);
                  onClose();
                }}
                style={styles.clear}
                labelStyle={styles.clearLabel}
                hitSlop={SLOP_44}
              />
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 16,
    backgroundColor: "rgba(42, 36, 64, 0.8)",
  },
  dialog: {
    maxHeight: "90%",
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.ink,
    boxShadow: pixelShadow(8),
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 16,
    borderBottomWidth: 3,
    borderColor: colors.track,
  },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 2,
    color: colors.ink,
  },
  close: {
    alignItems: "center",
    justifyContent: "center",
    width: 48,
    height: 48,
  },
  closeMark: { fontFamily: fonts.pixelBold, fontSize: 28, color: colors.ink },
  body: { gap: 18, padding: 16 },
  clear: { alignSelf: "flex-start", borderColor: colors.ink },
  clearLabel: { fontSize: 13, letterSpacing: 2, color: colors.ink },
});
