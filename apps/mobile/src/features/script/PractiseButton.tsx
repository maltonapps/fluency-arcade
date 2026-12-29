import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { useLevelWide, wideGo } from "@/features/level-check/levelStyles";
import { onePress } from "@/lib/onePress";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useWide } from "@/lib/WideScreen";

import { lessonStyles } from "./lessonStyles";

/** PRACTISE, under TONES' and MEET's tiles, where a desktop's keys start; AGAIN or the last drill's answers sat in its place, so a double-click doesn't press it too. */
export function PractiseButton({ onPractise }: { onPractise: () => void }) {
  const t = useTranslations();
  const wide = useLevelWide();
  const first = useFirstFocus(useWide() !== null);

  return (
    <PixelButton
      ref={first}
      label={t("script.practise")}
      onPress={onePress(onPractise)}
      style={[lessonStyles.practise, wide && wideGo(wide)]}
      labelStyle={lessonStyles.practiseLabel}
    />
  );
}
