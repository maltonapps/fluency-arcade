import {
  type PlacedSet,
  trainingMinutes,
} from "@fluency-arcade/core/features/training/training";
import { trainingCard } from "@fluency-arcade/core/features/training/trainingCards";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useFocusEffect, useRouter } from "expo-router";
import type { ReactElement } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useInFlight } from "@/lib/useInFlight";
import { colors, fonts } from "@/theme/theme";

import { SetCard } from "./SetCard";
import {
  CARD_GAP,
  Foot,
  GoButton,
  page,
  useTrainingLayout,
  useWideTraining,
} from "./TrainingScreen";

/** GET PREMIUM, in START's place: the premium screen, whose BACK returns here. */
function GetPremium() {
  const t = useTranslations();
  const router = useRouter();
  // One screen a press: a double tap would push it twice.
  const opening = useInFlight<true>();

  // Back on this screen, it opens again.
  useFocusEffect(opening.stop);

  return (
    <GoButton
      label={t("premium.getPremium")}
      onPress={() => {
        if (opening.start(true)) {
          router.push("/premium");
        }
      }}
    />
  );
}

/** The sets' cards: a phone's column, an upright tablet's two columns, or one row. */
function Cards({ cards }: { cards: ReactElement[] }) {
  const layout = useTrainingLayout();
  const wide = useWideTraining();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.cards,
        wide && {
          gap: CARD_GAP,
          paddingRight: wide.drop,
          paddingBottom: wide.drop,
        },
      ]}
    >
      {layout === "phone" && cards}
      {layout === "wide" && (
        <View style={[styles.row, styles.middle, wide && styles.wideRow]}>
          {cards.map((card) => (
            <View
              key={card.key}
              style={[
                styles.quarter,
                wide && {
                  flex: 0,
                  flexBasis: wide.card,
                  maxWidth: wide.card,
                },
              ]}
            >
              {card}
            </View>
          ))}
        </View>
      )}
      {layout === "tablet" && (
        <>
          <View style={[styles.row, wide && styles.wideRow]}>
            {cards.slice(0, 2)}
          </View>
          {/* A desktop's keep a second row's room, as the website's. */}
          {(cards.length > 2 || wide) && (
            <View style={[styles.row, wide && styles.wideRow]}>
              {cards.slice(2)}
              {cards.length === 3 && <View style={styles.gap} />}
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

/** Today's training before START, or left part way (round 80, boards training-start-*): a card for each set still to play, about how long they take, and START, or GET PREMIUM for a free player. */
export function TrainingStart({
  pack,
  open,
  sets,
  busy,
  failed,
  onStart,
}: {
  pack: LanguagePack;
  /** Whether START plays it. */
  open: boolean;
  sets: PlacedSet[];
  /** START was pressed and the training hasn't opened yet. */
  busy: boolean;
  /** The last START didn't get through. */
  failed: boolean;
  onStart: () => void;
}) {
  const t = useTranslations();
  const layout = useTrainingLayout();
  const wide = useWideTraining();
  const tablet = layout !== "phone";

  if (sets.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.nothing}>{t("study.board.nothing")}</Text>
      </View>
    );
  }

  const cards = sets.map((set) => (
    <SetCard key={set.place} card={trainingCard(pack, set)} pack={pack} />
  ));

  return (
    <View style={[page.page, layout === "wide" && page.wide, wide?.page]}>
      <Cards cards={cards} />
      <Foot>
        <Text
          accessibilityLiveRegion={failed ? "assertive" : "none"}
          style={[styles.minutes, tablet && !wide && styles.tabletMinutes]}
        >
          {failed
            ? t("study.loadFailed")
            : t("study.board.minutes", { min: trainingMinutes(sets) })}
        </Text>
        {open ? (
          <GoButton label={t("start")} disabled={busy} onPress={onStart} />
        ) : (
          <GetPremium />
        )}
      </Foot>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: "center", justifyContent: "center" },
  nothing: {
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 2,
    color: colors.board,
    textAlign: "center",
  },
  // Room for the cards' shadow.
  cards: { flexGrow: 1, gap: 16, paddingRight: 8, paddingBottom: 8 },
  row: { flex: 1, flexDirection: "row", gap: 22 },
  wideRow: { gap: CARD_GAP },
  // Fewer than four sets keep the four's size, in the middle.
  middle: { justifyContent: "center" },
  quarter: { flex: 1, maxWidth: "23.5%" },
  gap: { flex: 1 },
  minutes: {
    // No `flexShrink`: with it, Yoga counts no width for it and never wraps the foot.
    flexGrow: 1,
    maxWidth: "100%",
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 2,
    color: colors.board,
  },
  tabletMinutes: { fontSize: 20 },
});
