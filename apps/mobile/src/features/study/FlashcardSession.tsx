import type {
  StudyAction,
  StudyCard,
  StudySession,
} from "@fluency-arcade/core/features/study/flashcards";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { WideScroll } from "@/components/WideScroll";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { Flashcard } from "./Flashcard";
import { SessionEnd } from "./SessionEnd";
import { useSessionWide } from "./useSessionWide";

/**
 * A flashcard session (board St58APhone, card front, flipped, session
 * end): its own top (BACK to the options board, the card count, sound, STUDY · the
 * set), the progress steps, then the card or the session end.
 */
export function FlashcardSession({
  pack,
  cards,
  session,
  setName,
  tomorrow,
  busy,
  onAction,
  onMore,
  onBack,
}: {
  pack: LanguagePack;
  cards: StudyCard[];
  session: StudySession;
  setName: string;
  /** Cards due tomorrow in the session's direction (both of them under BOTH), for the session end. */
  tomorrow: number;
  busy: boolean;
  onAction: (action: StudyAction) => void;
  onMore: () => void;
  onBack: () => void;
}) {
  const t = useTranslations();
  const wide = useSessionWide();
  const total = cards.length;
  const done = new Set(
    session.ratings.filter((r) => r.rating !== "again").map((r) => r.itemId),
  ).size;
  const count = { n: Math.min(done + 1, total), total };
  const itemId = session.queue.at(0);
  const card = cards.find((c) => c.itemId === itemId);
  const item = itemId === undefined ? undefined : findItem(pack, itemId);
  const end = (
    <SessionEnd
      session={session}
      setName={setName}
      tomorrow={tomorrow}
      busy={busy}
      onMore={onMore}
      onBack={onBack}
    />
  );

  return (
    <>
      <AreaHeader
        title={t("study.sessionTitle", { set: setName })}
        strip={colors.player}
        ownRow
        account={false}
        onBack={onBack}
        backLabel={t("study.backAria")}
        status={item && <CardCount {...count} />}
      />
      {itemId === undefined ? (
        wide ? (
          <WideScroll wide={wide} style={styles.wideEnd}>
            {end}
          </WideScroll>
        ) : (
          <ScrollView contentContainerStyle={styles.end}>{end}</ScrollView>
        )
      ) : (
        <>
          <Steps done={done} total={total} />
          {card && item && item.kind !== "grammar" && (
            <Flashcard
              key={`${card.itemId}:${session.ratings.length}`}
              pack={pack}
              card={card}
              item={item}
              session={session}
              setName={setName}
              onAction={onAction}
            />
          )}
        </>
      )}
    </>
  );
}

/** The shown card's number of all, in the top bar. */
function CardCount({ n, total }: { n: number; total: number }) {
  const t = useTranslations();
  const wide = useWide() !== null;

  return (
    <Text
      accessibilityLabel={t("study.countAria", { n, total })}
      style={[styles.count, wide && styles.wideCount]}
    >
      {t("study.count", { n, total })}
    </Text>
  );
}

/** The progress steps: one per card, done ones teal, the shown one gold. */
function Steps({ done, total }: { done: number; total: number }) {
  const t = useTranslations();
  const framed = useWide() !== null;
  const wide = useSessionWide() !== null;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t("study.stepsAria", {
        n: Math.min(done + 1, total),
        total,
      })}
      style={[styles.steps, framed && styles.framedSteps]}
    >
      {/* Index keys: the steps are fixed while shown. */}
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[
            styles.step,
            wide && styles.wideStep,
            i < done && styles.stepDone,
            i === done && styles.stepNow,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  count: {
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 2,
    color: colors.board,
  },
  wideCount: { fontSize: 21 },
  steps: { flexDirection: "row", gap: 4, marginTop: 16, marginBottom: 20 },
  // The page keeps its own space round them.
  framedSteps: { marginTop: 0, marginBottom: 0 },
  step: { flex: 1, height: 8, backgroundColor: colors.muted },
  wideStep: { height: 10, backgroundColor: "#4e4670" },
  stepDone: { backgroundColor: colors.player },
  stepNow: { backgroundColor: colors.accent },
  wideEnd: { alignItems: "center", justifyContent: "center" },
  end: { paddingTop: 20, paddingRight: 8, paddingBottom: 16 },
});
