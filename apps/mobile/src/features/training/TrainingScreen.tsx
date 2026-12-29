import type { ComponentProps, ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Loading } from "@/components/Loading";
import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { useScreenSize } from "@/lib/useScreenSize";
import { useWide } from "@/lib/WideScreen";
import { colors, pixelShadow, TABLET_WIDTH } from "@/theme/theme";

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

/** The training's layout: a phone's column, an upright tablet's two columns, or one row, in the middle, on a tablet on its side and on every desktop, a monitor turned upright too. */
export function useTrainingLayout(): "phone" | "tablet" | "wide" {
  const { width, height } = useScreenSize();
  const wide = useWide();
  const upright = wide ? wide.upright : height >= width;

  return width < TABLET_WIDTH ? "phone" : upright ? "tablet" : "wide";
}

/** The cards' and the end's shadow, one size at every step on a desktop. */
const DROP = 8;

/** The start's and the end's desktop sizes, the website's (`training.module.css`); null on a phone's or a tablet's layout. */
export function useWideTraining() {
  const wide = useWide();
  const across = useTrainingLayout() === "wide" ? 4 : 2;

  if (!wide) {
    return null;
  }

  /** One card of the row. */
  const card = (wide.inside - DROP / wide.s - (across - 1) * CARD_GAP) / across;

  return {
    /** The room for the shadow, on the right of what has one. */
    drop: DROP / wide.s,
    page: [widePage.page, !wide.upright && widePage.middle],
    shadow: { boxShadow: pixelShadow(DROP / wide.s) },
    /** A yellow button, whose height isn't multiplied by the step. */
    go: { minHeight: 48 / wide.s, paddingVertical: 0 },
    card,
  };
}

/** The room between two cards on a desktop. */
export const CARD_GAP = 18;

const widePage = StyleSheet.create({
  page: { gap: 26, paddingTop: 0 },
  // Sideways, no taller than the boards, in the middle of the page.
  middle: { width: "100%", maxHeight: 468, marginVertical: "auto" },
});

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

/** The foot's one yellow button. */
export function GoButton({
  ref,
  label,
  disabled,
  onPress,
}: Pick<
  ComponentProps<typeof PixelButton>,
  "ref" | "label" | "disabled" | "onPress"
>) {
  const wide = useWideTraining();
  const phone = useTrainingLayout() === "phone";

  return (
    <PixelButton
      ref={ref}
      label={label}
      disabled={disabled}
      onPress={onPress}
      style={[page.go, wide?.go]}
      labelStyle={[page.goLabel, !phone && !wide && page.goLabelTablet]}
    />
  );
}

/** The foot under the cards or the end's board. */
export function Foot({ children }: { children: ReactNode }) {
  const wide = useWideTraining();

  return (
    <View
      style={[
        page.foot,
        wide && {
          minHeight: wide.go.minHeight,
          paddingRight: wide.drop,
          paddingBottom: 0,
        },
      ]}
    >
      {children}
    </View>
  );
}
