import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Loading } from "@/components/Loading";
import { Screen } from "@/components/Screen";
import { useScreenSize } from "@/lib/useScreenSize";
import { colors, TABLET_WIDTH } from "@/theme/theme";

/** The training's screen around its sets: BACK to the hub, the TRAINING strip and the sound button, over its start or its end. */
export function TrainingScreen({ children }: { children: ReactNode }) {
  const t = useTranslations("training");

  return (
    <Screen>
      <AreaHeader title={t("title")} strip={colors.flame} />
      {children}
    </Screen>
  );
}

/** While the account's training is read: nothing under the bar yet, as today's may be done, or have any one to four sets. */
export function TrainingWaiting() {
  return (
    <TrainingScreen>
      <Loading />
    </TrainingScreen>
  );
}

/** The training's layout: a phone's column, an upright tablet's two columns, or one row, in the middle, on a tablet on its side. */
export function useTrainingLayout(): "phone" | "tablet" | "wide" {
  const { width, height } = useScreenSize();

  return width < TABLET_WIDTH ? "phone" : width > height ? "wide" : "tablet";
}

/** The start's and the end's shared parts: the page, and the foot with its one yellow button. */
export const page = StyleSheet.create({
  page: { flex: 1, gap: 14, paddingTop: 16 },
  // On its side a tablet has more height than the boards use.
  wide: { width: "100%", maxHeight: 585, marginVertical: "auto" },
  foot: {
    flexDirection: "row",
    // The button goes under the text beside it when both don't fit in a line.
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "flex-end",
    columnGap: 16,
    rowGap: 8,
    minHeight: 52,
    // The button's shadow ends where the cards' does.
    paddingRight: 8,
    paddingBottom: 4,
  },
  go: { minHeight: 48, paddingHorizontal: 20 },
  goLabel: { fontSize: 16, letterSpacing: 2 },
  goLabelTablet: { fontSize: 20 },
});

/** The foot under the cards or the end's board. */
export function Foot({ children }: { children: ReactNode }) {
  return <View style={page.foot}>{children}</View>;
}
