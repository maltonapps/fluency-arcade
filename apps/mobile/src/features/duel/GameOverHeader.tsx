import {
  type SavedGame,
  toldBest,
} from "@fluency-arcade/core/features/duel/gameSave";
import { langText } from "@fluency-arcade/core/game/types";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { NotSaved } from "./NotSaved";
import { ScoreRow } from "./ScoreRow";

/**
 * Game over's head: GAME OVER, the result and START (`children`), stacked in
 * the middle. On a desktop it is one row over a review list (`overList`), as
 * on the website, but still stacked with none, or on a tablet held upright.
 */
export function GameOverHeader({
  state,
  pack,
  onRetrySave,
  score,
  resultLine,
  verdict,
  detail,
  overList,
  children,
}: {
  state: SavedGame & { practice: boolean };
  pack: LanguagePack;
  onRetrySave: () => void;
  score: string;
  resultLine: string | undefined;
  verdict: string | undefined;
  detail: string | undefined;
  overList: boolean;
  children: ReactNode;
}) {
  const t = useTranslations();
  const wide = useWide();
  const inRow = wide !== null && !wide.upright && overList;

  return (
    <View style={[styles.header, inRow && styles.headerRow]}>
      <Text
        accessibilityRole="header"
        style={[
          styles.title,
          wide && (overList ? styles.listTitle : styles.aloneTitle),
        ]}
      >
        {t("gameOver")}
      </Text>
      <View style={[styles.summary, inRow && styles.rowSummary]}>
        <ScoreRow
          start={inRow}
          score={score}
          tag={state.practice ? t("practice.tag") : undefined}
          verdict={verdict}
          newBest={toldBest(state)}
        />
        <NotSaved start={inRow} save={state.save} onRetry={onRetrySave} />
        {resultLine != null && (
          <Text style={styles.resultLine}>{resultLine}</Text>
        )}
        {detail != null && <Text style={styles.detail}>{detail}</Text>}
        {/* The website shows the detail in the phrase's place. */}
        {!(wide && detail != null) && <Phrase pack={pack} />}
      </View>
      <View style={inRow ? null : styles.stackedStart}>{children}</View>
    </View>
  );
}

/** The pack's game-over phrase, if it has one. */
function Phrase({ pack }: { pack: LanguagePack }) {
  const phrase = pack.feedback.gameOver;

  return (
    phrase != null && (
      <LangText t={langText(pack.meta.target, phrase)} style={styles.phrase} />
    )
  );
}

const styles = StyleSheet.create({
  // Centred, as the web's game over is on a phone; the review list under it stays left-aligned.
  header: { alignItems: "center", gap: 6 },
  summary: { alignSelf: "stretch", alignItems: "center", gap: 6 },
  stackedStart: { marginTop: 10 },
  headerRow: { flexDirection: "row", gap: 20 },
  rowSummary: {
    flex: 1,
    alignSelf: "center",
    alignItems: "flex-start",
    gap: 5,
  },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 40,
    letterSpacing: 3,
    color: colors.ink,
    textAlign: "center",
  },
  aloneTitle: { fontSize: 60, lineHeight: 64 },
  listTitle: { fontSize: 46, lineHeight: 50 },
  // The score's look (`ScoreRow`).
  resultLine: {
    fontFamily: fonts.pixel,
    fontSize: 20,
    color: colors.ink,
    textAlign: "center",
  },
  // The web's `.overWords`.
  detail: {
    fontFamily: fonts.pixel,
    fontSize: 17,
    letterSpacing: 1,
    color: colors.muted,
    textAlign: "center",
  },
  phrase: { fontSize: 18, color: colors.muted, textAlign: "center" },
});
