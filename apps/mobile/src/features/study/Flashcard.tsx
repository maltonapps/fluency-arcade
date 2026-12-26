import type {
  StudyAction,
  StudyCard,
  StudySession,
} from "@fluency-arcade/core/features/study/flashcards";
import {
  type LangText as LangTextValue,
  langText,
  targetText,
} from "@fluency-arcade/core/game/types";
import type {
  LanguageInfo,
  LanguagePack,
  PhraseItem,
  WordItem,
} from "@fluency-arcade/core/packs/types";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { DottedRule } from "@/features/wordbook/DottedRule";
import { colors, fonts, pixelShadow } from "@/theme/theme";

import { CARD_SHADOW, Ratings, RatingsRoom } from "./Ratings";

/** A prompt this long or longer shows smaller, so a base meaning fits the card. */
const LONG_PROMPT = 8;

/**
 * One flashcard (board St58APhone, card front and flipped): the prompt on
 * its front in its direction's prompt kind (the session's, or its own
 * under BOTH): the target word, or its main meaning, which a tap or FLIP turns over; then the answer (the target
 * word, its meanings and its pack note) over the four ratings.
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
  const t = useTranslations();
  const { target, base } = pack.meta;

  if (session.flippedAt === null) {
    const asksTarget = card.direction === "toBase";

    return (
      <Front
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
    <View style={styles.stage}>
      <View style={[styles.card, styles.back]}>
        <Text style={styles.corner}>{t("study.answer")}</Text>
        {/* On a short phone a long note scrolls inside the card, which keeps its size. */}
        <ScrollView contentContainerStyle={[styles.middle, styles.scrolled]}>
          <LangText t={targetText(target, item)} style={styles.answer} />
          <DottedRule color={colors.line} style={styles.rule} />
          <LangText
            t={langText(base, item.base[0] ?? "")}
            style={styles.meaning}
          />
          {item.base.length > 1 && (
            <LangText
              t={langText(base, item.base.slice(1).join(" · "))}
              style={styles.others}
            />
          )}
          {card.note != null && (
            <LangText t={langText(base, card.note)} style={styles.note} />
          )}
        </ScrollView>
      </View>
      <Ratings
        card={card}
        session={session}
        flippedAt={session.flippedAt}
        onRate={(rating) => onAction({ type: "rate", rating, at: Date.now() })}
      />
    </View>
  );
}

/** A card's front: its prompt's language and study set in the corners, the prompt, and FLIP. */
function Front({
  lang,
  prompt,
  setName,
  onFlip,
}: {
  lang: LanguageInfo;
  prompt: LangTextValue;
  setName: string;
  onFlip: () => void;
}) {
  const t = useTranslations();

  return (
    <View style={styles.stage}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("study.flipAria", { prompt: prompt.text })}
        onPress={onFlip}
        style={[styles.card, styles.front]}
      >
        <View style={styles.corners}>
          <Text style={styles.corner}>{lang.name.toUpperCase()}</Text>
          <Text style={styles.corner}>{setName}</Text>
        </View>
        <View style={[styles.middle, styles.fill]}>
          <LangText
            t={prompt}
            style={[
              styles.prompt,
              prompt.text.length >= LONG_PROMPT && styles.promptLong,
            ]}
          />
        </View>
      </Pressable>
      {/* Only as wide as its word, centred in the ratings' height (#1306). */}
      <RatingsRoom>
        <PixelButton label={t("study.flip")} onPress={onFlip} />
      </RatingsRoom>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { flex: 1, gap: 22, paddingRight: CARD_SHADOW, paddingBottom: 8 },
  card: { flex: 1, padding: 18, backgroundColor: colors.board },
  front: { boxShadow: pixelShadow(CARD_SHADOW) },
  back: { boxShadow: pixelShadow(CARD_SHADOW, colors.player) },
  corners: { flexDirection: "row", justifyContent: "space-between" },
  corner: {
    fontFamily: fonts.pixel,
    fontSize: 11,
    letterSpacing: 2,
    color: colors.muted,
  },
  middle: { alignItems: "center", justifyContent: "center", gap: 10 },
  fill: { flex: 1 },
  // As tall as its text, and at least the card's room.
  scrolled: { flexGrow: 1 },
  prompt: {
    fontSize: 52,
    lineHeight: 64,
    color: colors.ink,
    textAlign: "center",
  },
  promptLong: { fontSize: 32, lineHeight: 40 },
  answer: {
    fontSize: 40,
    lineHeight: 50,
    color: colors.ink,
    textAlign: "center",
  },
  rule: { alignSelf: "stretch", marginHorizontal: 64 },
  meaning: {
    fontSize: 26,
    lineHeight: 34,
    color: colors.ink,
    textAlign: "center",
  },
  others: { fontSize: 17, color: colors.softInk, textAlign: "center" },
  note: {
    fontSize: 15,
    lineHeight: 21,
    color: colors.muted,
    textAlign: "center",
  },
});
