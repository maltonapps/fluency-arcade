import { reviewAsked } from "@fluency-arcade/core/game/duel";
import type { Miss } from "@fluency-arcade/core/game/types";
import { View } from "react-native";
import { useTranslations } from "use-intl";

import {
  MissedRow,
  MissLine,
  ReviewAnswer,
  ReviewHeading,
} from "./ReviewParts";

/** The rounds lost, each as what was asked, the accepted answer and what the player did. */
export function ReviewList({ misses }: { misses: Miss[] }) {
  const t = useTranslations();

  return (
    <View>
      <ReviewHeading>{t("toReview")}</ReviewHeading>
      {/* Index keys: the list is fixed while shown. */}
      {misses.map((miss, i) => (
        <MissRow key={i} miss={miss} />
      ))}
    </View>
  );
}

function MissRow({ miss }: { miss: Miss }) {
  const { prompt, gap, reveal } = miss.round;

  return (
    <MissedRow asked={reviewAsked(miss.round)} given={<MissLine miss={miss} />}>
      {/* A gap round's answer is its whole sentence with the missing piece marked. */}
      <ReviewAnswer
        t={gap ? prompt : reveal}
        piece={gap && { ...gap, marked: reveal.text }}
      />
    </MissedRow>
  );
}
