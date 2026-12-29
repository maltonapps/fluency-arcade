import type { GestureResponderEvent } from "react-native";
import { StyleSheet } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { lessonStyles } from "@/features/script/lessonStyles";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useWide } from "@/lib/WideScreen";

import { wideGo } from "./lessonLayout";

/** MEET 5 WORDS' START, where a desktop's keys start. Without `onStart`, while the words load, it keeps its look and does nothing. */
export function StartButton({
  onStart,
}: {
  onStart?: (press: GestureResponderEvent) => void;
}) {
  const t = useTranslations();
  const wide = useWide();
  const go = wide && wideGo(wide);
  const first = useFirstFocus(wide !== null && onStart !== undefined);

  return (
    <PixelButton
      ref={first}
      label={t("lessons.start")}
      disabled={!onStart}
      onPress={(press) => onStart?.(press)}
      style={[
        lessonStyles.practise,
        styles.start,
        go?.button,
        !onStart && styles.still,
      ]}
      labelStyle={[lessonStyles.practiseLabel, go?.label]}
    />
  );
}

const styles = StyleSheet.create({
  start: { minWidth: 150 },
  still: { opacity: 1 },
});
