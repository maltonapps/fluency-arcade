import {
  ALL_GOOD,
  correctedParts,
} from "@fluency-arcade/core/features/red-pen/redPenRounds";
import type { Miss } from "@fluency-arcade/core/game/types";
import { View } from "react-native";
import { useLocale, useTranslations } from "use-intl";

import {
  MissedRow,
  MissLine,
  ReviewAnswer,
  ReviewHeading,
} from "@/features/duel/ReviewParts";

/**
 * A Red pen run's TO REVIEW (#1453): each missed sentence's meaning, the
 * right sentence with its corrected word marked (plain when nothing was
 * wrong), and what the player did: the tile, ALL GOOD or the wrong fix
 * struck, or TOO SLOW.
 */
export function RedPenReview({ misses }: { misses: Miss[] }) {
  const t = useTranslations();
  const locale = useLocale();

  return (
    <View>
      <ReviewHeading>{t("toReview")}</ReviewHeading>
      {/* Index keys: the list is fixed while shown. */}
      {misses.map((miss, i) => {
        const parts = correctedParts(miss.round);

        return (
          <MissedRow
            key={i}
            asked={miss.round.translation}
            given={
              <MissLine
                miss={miss}
                said={
                  miss.given === ALL_GOOD
                    ? { text: t("redPen.allGood"), lang: locale, dir: "ltr" }
                    : undefined
                }
              />
            }
          >
            <ReviewAnswer
              t={miss.round.reveal}
              piece={parts && { ...parts, marked: parts.corrected }}
            />
          </MissedRow>
        );
      })}
    </View>
  );
}
