import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { PixelArt } from "@/components/ui/PixelArt";
import { HubCard } from "@/features/hub/HubCard";
import { LessonsIcon } from "@/features/lessons/LessonsIcon";
import { BookArt } from "@/features/wordbook/BookArt";
import { colors } from "@/theme/theme";

/** STUDY's stack of flashcards, the web's `CardStackIcon`, on the book's 7 × 6 grid and at its px, which leaves no seam between rows: the cards' edges, and the front card's face. */
const STACK_ROWS = [
  "0011111",
  "0010001",
  "1111101",
  "1000101",
  "1000111",
  "1111100",
] as const;
const FACE_ROWS = [
  "0000000",
  "0000000",
  "0000000",
  "0111000",
  "0111000",
  "0000000",
] as const;

/**
 * The study hub (#1220), as on the web: under STUDY's top bar, a card for
 * word lessons (#1342), one for study mode's options board and one for the Wordbook, in the hub's card
 * style. It reads no study data, so it shows at once.
 */
export function StudyHub() {
  const t = useTranslations();
  const router = useRouter();

  return (
    <Screen>
      <AreaHeader title={t("study.title")} strip={colors.player} />
      <ScrollView
        accessibilityLabel={t("study.hubLabel")}
        contentContainerStyle={styles.cards}
      >
        <HubCard
          icon={<LessonsIcon />}
          name={t("lessons.title")}
          edge={colors.player}
          onPress={() => router.push("/study/lessons")}
        />
        <HubCard
          icon={
            <View>
              <PixelArt rows={STACK_ROWS} px={6} color={colors.player} />
              <View style={styles.face}>
                <PixelArt rows={FACE_ROWS} px={6} color={colors.accent} />
              </View>
            </View>
          }
          name={t("study.practise")}
          edge={colors.player}
          onPress={() => router.push("/study/session")}
        />
        <HubCard
          icon={<BookArt px={6} color={colors.player} />}
          name={t("study.wordbook")}
          edge={colors.player}
          onPress={() => router.push("/wordbook")}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // At least the screen's height, so the cards have the spare height to share.
  cards: {
    flexGrow: 1,
    gap: 22,
    paddingTop: 22,
    paddingRight: 8,
    paddingBottom: 16,
  },
  face: { position: "absolute", top: 0, left: 0 },
});
