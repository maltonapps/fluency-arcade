import { STUDY } from "@fluency-arcade/core/config/game";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { colors } from "@/theme/theme";

import { RowFace, rowStyles } from "./BoardRows";
import { BoardScreen } from "./BoardScreen";
import { CardRoom } from "./FirstCard";
import { BoardFrame } from "./OptionsBoard";
import { GoRow } from "./SessionGo";
import { SizeRow } from "./SizeRow";

/** A value not known yet: a flat block the size of `text`, which it hides. */
function Block({ text }: { text: string }) {
  return <Text style={styles.block}>{text}</Text>;
}

/** A row that opens a list, its value not known yet. */
function RowSkeleton({ label, text }: { label: string; text: string }) {
  return (
    <View style={rowStyles.row}>
      <RowFace label={label}>
        <Block text={text} />
      </RowFace>
    </View>
  );
}

const still = () => undefined;

/**
 * The study screen while the shelf is read: the options board's rows,
 * built from the same row parts with their labels in place and their
 * values flat blocks (LEVEL only shows for NEW WORDS), and YOUR SESSION's
 * blank card and START, so nothing moves when the board arrives. Screen readers hear only
 * LOADING.
 */
export function StudySkeleton({
  wide,
  beside,
}: {
  wide: boolean;
  beside: boolean;
}) {
  const t = useTranslations();

  return (
    <BoardScreen
      beside={beside}
      board={
        <View
          accessible
          accessibilityLabel={t("nav.loading")}
          accessibilityState={{ busy: true }}
        >
          <View
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
          >
            <SkeletonRows />
          </View>
        </View>
      }
      card={
        <CardRoom panel={wide}>
          <View />
        </CardRoom>
      }
      go={
        <GoRow
          panel={wide}
          minutes={null}
          label={t("study.studyCount", { n: STUDY.size })}
          off
          play
          onStart={still}
        />
      }
    />
  );
}

/** The board's rows, their values flat blocks; every pack offers topics today. */
function SkeletonRows() {
  const t = useTranslations();

  return (
    <BoardFrame>
      <RowSkeleton label={t("study.board.deck")} text={t("study.sets.due")} />
      <RowSkeleton label={t("study.board.topic")} text={t("topics.all")} />
      <RowSkeleton
        label={t("study.board.direction")}
        text={t("study.board.both")}
      />
      <SizeRow size={STUDY.size} min={1} count={null} onSize={still} />
      <RowSkeleton
        label={t("study.board.type")}
        text={t("study.flashcards").toUpperCase()}
      />
    </BoardFrame>
  );
}

const styles = StyleSheet.create({
  // In its own colour: Android drops a transparent colour on nested text.
  block: { color: colors.track, backgroundColor: colors.track },
});
