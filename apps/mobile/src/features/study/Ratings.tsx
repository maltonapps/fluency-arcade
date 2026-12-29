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
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { SCREEN_SIDES } from "@/features/script/lessonStyles";
import { groupProps } from "@/lib/ariaProps";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useScreenSize } from "@/lib/useScreenSize";
import { useWide } from "@/lib/WideScreen";
import { colors, pixelShadow } from "@/theme/theme";

import { Rate } from "./Rate";
import {
  NAME_SPACING,
  RATING_PAD,
  RATINGS_GAP,
  ratingsLayout,
  WIDE_RATINGS,
} from "./ratingsLayout";
import { useSessionWide } from "./useSessionWide";

/** The card's and the ratings' width on a desktop, and the ratings' height. */
export const WIDE_CARD = 608;
const WIDE_RATE = 78;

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
  const { width, fontScale } = useScreenSize();
  const names = RATINGS.map((rating) => ({
    rating,
    name: t(`study.ratings.${rating}`),
  }));
  const framed = useWide();
  const wide = useSessionWide() !== null;
  const room = framed ? framed.inside : width - SCREEN_SIDES;
  const texts = names.map(({ name }) => name);
  const { fontSize, twoRows } = wide
    ? ratingsLayout(texts, WIDE_CARD, fontScale, WIDE_RATINGS)
    : ratingsLayout(texts, room - CARD_SHADOW, fontScale);

  return {
    names,
    row: [
      styles.ratings,
      twoRows && styles.twoRows,
      wide && styles.wideRatings,
    ],
    box: [styles.box, twoRows && styles.half],
    rate: [styles.rate, wide && styles.wideRate],
    label: [styles.name, wide && styles.wideName, { fontSize }],
    detail: wide && styles.wideDetail,
  };
}

/**
 * The four ratings under a flipped card, each with when the card would come
 * back: FSRS's own preview from the card's answers so far, this session's
 * included, as of the flip. On a desktop each has its key number, which rates
 * too, and the keys start on GOOD.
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
  const { names, row, box, rate, label, detail } = useRatingNames();
  const good = useFirstFocus(useWide() !== null);
  const now = new Date(flippedAt);
  const times = sessionComeBackTimes(card, session, now);
  const comeBack = (when: ComeBack) =>
    when.unit === "soon"
      ? t("study.comeBack.soon")
      : t(`study.comeBack.${when.unit}`, { n: when.n });

  return (
    <View {...groupProps(t("study.rateGroup"))} style={row}>
      {names.map(({ rating, name }, i) => {
        const when = comeBack(
          comeBackIn(times[rating].getTime() - now.getTime()),
        );

        return (
          <Rate
            key={rating}
            ref={rating === "good" ? good : undefined}
            keyNumber={i + 1}
            name={name}
            when={when}
            onRate={() => onRate(rating)}
            boxStyle={box}
            style={[rate, { backgroundColor: RATING_COLORS[rating] }]}
            labelStyle={label}
            detailStyle={detail}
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
  const { names, row, box, rate, label } = useRatingNames();

  return (
    <View>
      <View pointerEvents="none" aria-hidden style={[row, styles.unseen]}>
        {names.map(({ rating, name }) => (
          <PixelButton
            key={rating}
            label={name}
            detail={t("study.comeBack.soon")}
            onPress={() => undefined}
            style={[box, rate]}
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
  box: { flex: 1 },
  rate: { gap: 4, minHeight: 64, paddingHorizontal: RATING_PAD },
  wideRatings: { width: WIDE_CARD, gap: WIDE_RATINGS.gap },
  wideRate: {
    gap: 3,
    height: WIDE_RATE,
    boxShadow: pixelShadow(4, colors.ink),
  },
  wideName: { letterSpacing: 2, textAlign: "center" },
  wideDetail: { letterSpacing: 1 },
  // Past a third of the row each, so two fill a line.
  twoRows: { flexWrap: "wrap" },
  half: { flexBasis: "40%" },
  name: { letterSpacing: NAME_SPACING },
});
