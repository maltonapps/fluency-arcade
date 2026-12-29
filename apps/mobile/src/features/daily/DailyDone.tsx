import { missedStudyIds } from "@fluency-arcade/core/features/study/studySets";
import { type DuelState, missesOf } from "@fluency-arcade/core/game/duel";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { Zoomed } from "@/components/Zoomed";
import { StudyMissedButton } from "@/features/study/StudyMissedButton";
import { useAnnounce } from "@/lib/useAnnounce";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts } from "@/theme/theme";

import { type DailyLoad, DailyResult } from "./DailyResult";
import { DailyReview } from "./DailyReview";
import { DailyTile } from "./DailyTile";

/**
 * A daily challenge's end, DAILY DONE (design canvas round 69, option A
 * with C's motion, board Dd69FinalPhone, as the web app builds it): on the
 * white board under the light rule, the title with BACK at the right of the
 * same row (under it where the row is too narrow) and STUDY MISSED beside
 * it after a run with misses (round 70 option A, board Sm70A-DdPhone), the
 * scoreboard and the streak card, then TO REVIEW (round 46), or a line
 * saying all were right. No answer strip and no Stik coach row. On a desktop
 * the scoreboard and the streak card share a row, and the keys start on BACK.
 */
export function DailyDone({
  state,
  pack,
  load,
  onBack,
}: {
  state: DuelState;
  pack: LanguagePack;
  /** Undefined while the run is being sent; its `status` is null offline. */
  load: DailyLoad | undefined;
  onBack: () => void;
}) {
  const t = useTranslations();
  const wide = useWide();
  const first = useFirstFocus(wide !== null);
  const misses = missesOf(state.rounds);
  const right = state.rounds.length - misses.length;

  useAnnounce(
    `${t("daily.done")}. ${t("daily.rightAria", { n: right, total: state.rounds.length })}`,
  );

  return (
    <Zoomed style={styles.fill}>
      <ScrollView
        accessibilityLiveRegion="polite"
        style={[styles.rule, wide && { borderTopWidth: BORDER / wide.s }]}
        contentContainerStyle={[styles.panel, wide && wideStyles.panel]}
      >
        <View style={[styles.header, wide && wideStyles.header]}>
          <Text
            accessibilityRole="header"
            style={[styles.title, wide && wideStyles.title]}
          >
            {t("daily.done")}
          </Text>
          <View style={styles.actions}>
            <PixelButton
              ref={first}
              variant="quiet"
              label={`< ${t("nav.back")}`}
              accessibilityLabel={t(wide ? "nav.backAria" : "menuAria")}
              onPress={onBack}
              hoverStyle={styles.backHover}
              style={[styles.back, wide && wideStyles.back]}
              labelStyle={styles.backLabel}
            />
            <StudyMissedButton
              missed={{
                itemIds: missedStudyIds(
                  pack,
                  misses.map((m) => m.round.itemId),
                ),
                from: "daily",
              }}
              style={[styles.studyMissed, wide && wideStyles.studyMissed]}
            />
          </View>
        </View>
        <DailyResult state={state} load={load} />
        {misses.length > 0 ? (
          <DailyReview misses={misses} />
        ) : (
          <View
            style={[
              styles.perfect,
              wide && [wideStyles.perfect, { borderWidth: 3 / wide.s }],
            ]}
          >
            <DailyTile
              right
              side={wide ? 28 : undefined}
              style={styles.perfectTile}
            />
            <Text style={styles.perfectText}>
              {t("daily.allRight", { n: state.rounds.length })}
            </Text>
          </View>
        )}
      </ScrollView>
    </Zoomed>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  rule: { borderTopWidth: BORDER, borderColor: colors.strip },
  panel: { gap: 20, paddingHorizontal: 16, paddingVertical: 18 },
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 14,
  },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 30,
    lineHeight: 30,
    letterSpacing: 3,
    color: colors.ink,
  },
  // Outlined in ink on the white board.
  back: { minHeight: 48, borderColor: colors.ink },
  backHover: { backgroundColor: colors.track },
  backLabel: { color: colors.ink },
  // At BACK's height.
  studyMissed: { minHeight: 48 },
  // All right: a light teal line in TO REVIEW's place.
  perfect: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.playerPale,
    borderWidth: 3,
    borderColor: colors.ink,
  },
  perfectTile: { width: 28, height: 28 },
  perfectText: {
    flexShrink: 1,
    fontFamily: fonts.pixelBold,
    fontSize: 15,
    letterSpacing: 1,
    color: colors.ink,
  },
});

/** The desktop sizes over `styles`. */
const wideStyles = StyleSheet.create({
  panel: { gap: 23, paddingHorizontal: 40, paddingVertical: 26 },
  header: { gap: 17 },
  title: { fontSize: 37, lineHeight: 37 },
  back: { minHeight: 40, paddingHorizontal: 17, paddingVertical: 0 },
  studyMissed: { minHeight: 40, paddingVertical: 0 },
  perfect: { gap: 12, paddingHorizontal: 16, paddingVertical: 14 },
});
