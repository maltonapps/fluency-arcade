import type { ProgressSquare } from "@fluency-arcade/core/game/progressSquares";
import type { StyleProp, ViewStyle } from "react-native";
import { useTranslations } from "use-intl";

import { LineSquares } from "@/features/story/LineSquares";
import { useWide } from "@/lib/WideScreen";

/** A set's words as one bar (the web's), a part for each: right, missed, being asked or still to come. Many words leave less room between them. */
export function TrainingBar({
  parts,
  style,
}: {
  parts: ProgressSquare[];
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTranslations();
  const wide = useWide();

  return (
    <LineSquares
      states={parts}
      label={t("daily.rightAria", {
        n: parts.filter((p) => p === "right").length,
        total: parts.length,
      })}
      style={[
        // The website's keeps one size at every step.
        { gap: Math.min(3, 120 / parts.length) / (wide?.s ?? 1) },
        style,
      ]}
    />
  );
}
