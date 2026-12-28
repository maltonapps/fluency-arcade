import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { SLOP_44 } from "@/lib/tapSlop";

import { galleryStyles as g } from "./galleryStyles";

/** STUDY, read out with its topic's name: an outline under a picture (`quiet`), so the pictures are what is looked at, and gold in the opened one. `close` sets it closer, in a phone's frame. */
export function StudyTopic({
  name,
  quiet = false,
  close = false,
  onPress,
}: {
  name: string;
  quiet?: boolean;
  close?: boolean;
  onPress: () => void;
}) {
  const t = useTranslations();

  return (
    <PixelButton
      variant={quiet ? "quiet" : "primary"}
      label={t("study.study")}
      accessibilityLabel={t("wordbook.focus.weakTopicStudyAria", {
        name: name.toLowerCase(),
      })}
      hitSlop={SLOP_44}
      onPress={onPress}
      style={[g.study, close && g.closeStudy]}
      labelStyle={[g.studyLabel, close && g.closeLabel]}
    />
  );
}
