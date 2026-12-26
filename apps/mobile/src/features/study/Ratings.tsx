import {
  type ComeBack,
  comeBackIn,
} from "@fluency-arcade/core/features/study/comeBack";
import {
  sessionComeBackTimes,
  type StudyCard,
  type StudySession,
} from "@fluency-arcade/core/features/study/flashcards";
import {
  type CardRating,
  RATINGS,
} from "@fluency-arcade/core/game/fsrs/cardOf";
import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { SCREEN_SIDES } from "@/features/script/lessonStyles";
import { colors } from "@/theme/theme";

import {
  NAME_SPACING,
  RATING_PAD,
  RATINGS_GAP,
  ratingsLayout,
} from "./ratingsLayout";

/** The room the card's shadow takes at its side, which the ratings keep too. */
export const CARD_SHADOW = 8;

/** Each rating's colour, as the web's session styles give them. */
export const RATING_COLORS = {
  again: colors.rival,
  hard: colors.line,
  good: colors.player,
  easy: colors.accent,
} as const satisfies Record<CardRating, string>;

/** The ratings' names and styles, one arrangement for the four and for their room. */
function useRatingNames() {
  const t = useTranslations();
  const { width, fontScale } = useWindowDimensions();
  const names = RATINGS.map((rating) => ({
    rating,
    name: t(`study.ratings.${rating}`),
  }));
  const { fontSize, twoRows } = ratingsLayout(
    names.map(({ name }) => name),
    width - SCREEN_SIDES - CARD_SHADOW,
    fontScale,
  );

  return {
    names,
    row: [styles.ratings, twoRows && styles.twoRows],
    rate: [styles.rate, twoRows && styles.half],
    label: [styles.name, { fontSize }],
  };
}

/**
 * The four ratings under a flipped card, each with when the card would come
 * back: FSRS's own preview from the card's answers so far, this session's
 * included, as of the flip. No key numbers: a phone has no keys for them.
 */
export function Ratings({
  card,
  session,
  flippedAt,
  onRate,
}: {
  card: StudyCard;
  session: StudySession;
  flippedAt: number;
  onRate: (rating: CardRating) => void;
}) {
  const t = useTranslations();
  const { names, row, rate, label } = useRatingNames();
  const now = new Date(flippedAt);
  const times = sessionComeBackTimes(card, session, now);
  const comeBack = (when: ComeBack) =>
    when.unit === "soon"
      ? t("study.comeBack.soon")
      : t(`study.comeBack.${when.unit}`, { n: when.n });

  return (
    <View style={row}>
      {names.map(({ rating, name }) => {
        const when = comeBack(
          comeBackIn(times[rating].getTime() - now.getTime()),
        );

        return (
          <PixelButton
            key={rating}
            label={name}
            detail={when}
            accessibilityLabel={`${name}, ${when}`}
            onPress={() => onRate(rating)}
            style={[rate, { backgroundColor: RATING_COLORS[rating] }]}
            labelStyle={label}
          />
        );
      })}
    </View>
  );
}

/**
 * The ratings' room under a card's front: the four, unseen, with `children`
 * (FLIP) centred over them, so the card keeps its size on FLIP at any text
 * size (#1306).
 */
export function RatingsRoom({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const { names, row, rate, label } = useRatingNames();

  return (
    <View>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[row, styles.unseen]}
      >
        {names.map(({ rating, name }) => (
          <PixelButton
            key={rating}
            label={name}
            detail={t("study.comeBack.soon")}
            onPress={() => undefined}
            style={rate}
            labelStyle={label}
          />
        ))}
      </View>
      <View style={styles.over}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  unseen: { opacity: 0 },
  over: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  ratings: { flexDirection: "row", gap: RATINGS_GAP },
  rate: { flex: 1, gap: 4, minHeight: 64, paddingHorizontal: RATING_PAD },
  // Past a third of the row each, so two fill a line.
  twoRows: { flexWrap: "wrap" },
  half: { flexBasis: "40%" },
  name: { letterSpacing: NAME_SPACING },
});
