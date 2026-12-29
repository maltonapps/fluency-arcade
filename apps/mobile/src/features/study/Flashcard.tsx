import type {
  StudyAction,
  StudyCard,
  StudySession,
} from "@fluency-arcade/core/features/study/flashcards";
import { langText, targetText } from "@fluency-arcade/core/game/types";
import type {
  LanguagePack,
  PhraseItem,
  WordItem,
} from "@fluency-arcade/core/packs/types";
import type { ComponentProps } from "react";
import { ScrollView, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { DottedRule } from "@/features/wordbook/DottedRule";
import { letterEms } from "@/lib/ems";
import { widestPart } from "@/lib/pickFont";
import { colors } from "@/theme/theme";

import { CardFront } from "./CardFront";
import { CardStage, useWideCard } from "./CardStage";
import { CARD_ROOM, cardStyles, wideCardStyles } from "./cardStyles";
import { Ratings } from "./Ratings";

/** The answer's type size on a desktop. */
const WIDE_ANSWER = 64;

/**
 * One flashcard (board St58APhone, card front and flipped): the prompt on
 * its front in its direction's prompt kind (the session's, or its own
 * under BOTH): the target word, or its main meaning, which a tap or FLIP turns over; then the answer (the target
 * word, its meanings and its pack note) over the four ratings. On a desktop
 * the keys start on the card, which Space and Enter flip.
 */
export function Flashcard({
  pack,
  card,
  item,
  session,
  setName,
  onAction,
}: {
  pack: LanguagePack;
  card: StudyCard;
  /** A word, or a phrase the daily challenge asked (DUE takes it under to-base). */
  item: WordItem | PhraseItem;
  session: StudySession;
  setName: string;
  onAction: (action: StudyAction) => void;
}) {
  const { target, base } = pack.meta;

  if (session.flippedAt === null) {
    const asksTarget = card.direction === "toBase";

    return (
      <CardFront
        lang={asksTarget ? target : base}
        prompt={
          asksTarget
            ? targetText(target, item)
            : langText(base, item.base[0] ?? "")
        }
        setName={setName}
        onFlip={() => onAction({ type: "flip", at: Date.now() })}
      />
    );
  }

  return (
    <CardStage>
      <Back pack={pack} card={card} item={item} />
      <Ratings
        card={card}
        session={session}
        flippedAt={session.flippedAt}
        onRate={(rating) => onAction({ type: "rate", rating, at: Date.now() })}
      />
    </CardStage>
  );
}

/** A flipped card: the answer, its meanings and its note. */
function Back({
  pack,
  card,
  item,
}: Pick<ComponentProps<typeof Flashcard>, "pack" | "card" | "item">) {
  const t = useTranslations();
  const { target, base } = pack.meta;
  const size = useWideCard();
  const wide = size !== null;
  const word = targetText(target, item);
  // Each of its words on one line: German's longest is wider than the card.
  const font = Math.min(
    WIDE_ANSWER,
    CARD_ROOM / widestPart(word.text, letterEms),
  );
  const answer = (
    <>
      <LangText
        t={word}
        style={[
          cardStyles.answer,
          wide && { fontSize: font, lineHeight: 1.1 * font },
        ]}
      />
      {wide ? (
        <View style={wideCardStyles.rule} />
      ) : (
        <DottedRule color={colors.line} style={cardStyles.rule} />
      )}
      <LangText
        t={langText(base, item.base[0] ?? "")}
        style={[cardStyles.meaning, wide && wideCardStyles.meaning]}
      />
      {item.base.length > 1 && (
        <LangText
          t={langText(base, item.base.slice(1).join(" · "))}
          style={[cardStyles.others, wide && wideCardStyles.others]}
        />
      )}
      {card.note != null && (
        <LangText
          t={langText(base, card.note)}
          style={[cardStyles.note, wide && wideCardStyles.note]}
        />
      )}
    </>
  );

  return (
    <View
      style={[
        cardStyles.card,
        cardStyles.back,
        wide && [wideCardStyles.card, wideCardStyles.back, size],
      ]}
    >
      <Text style={[cardStyles.corner, wide && wideCardStyles.corner]}>
        {t("study.answer")}
      </Text>
      {wide ? (
        <View style={[cardStyles.middle, wideCardStyles.middle]}>{answer}</View>
      ) : (
        // On a short phone a long note scrolls inside the card, which keeps its size.
        <ScrollView
          contentContainerStyle={[cardStyles.middle, cardStyles.scrolled]}
        >
          {answer}
        </ScrollView>
      )}
    </View>
  );
}
