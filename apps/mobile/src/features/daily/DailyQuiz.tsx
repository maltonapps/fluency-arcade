import { dailyItemNumber } from "@fluency-arcade/core/features/daily/daily";
import { DAILY_OPTS } from "@fluency-arcade/core/features/daily/dailySet";
import { leavesOnEscape } from "@fluency-arcade/core/game/back";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { multipleChoiceRules } from "@fluency-arcade/core/game/minigames/multiple-choice/multipleChoiceRounds";
import { duelDirection } from "@fluency-arcade/core/game/minigames/shared/ids";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQuery } from "@tanstack/react-query";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { Zoomed } from "@/components/Zoomed";
import { unanswered } from "@/features/account/readLimit";
import { useBoardStyles } from "@/features/duel/boardStyles";
import { DuelFrame } from "@/features/duel/DuelFrame";
import { Hud } from "@/features/duel/Hud";
import { HurtFlash } from "@/features/duel/HurtFlash";
import { PromptBoard } from "@/features/duel/PromptBoard";
import { useSaveDuel } from "@/features/duel/useSaveGame";
import type { ControlsProps } from "@/game/controlsProps";
import { ChoiceControls } from "@/game/minigames/shared/ChoiceControls";
import { useSoloDuel } from "@/game/useSoloDuel";
import { groupProps, imageProps } from "@/lib/ariaProps";
import { useKey } from "@/lib/useKey";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts } from "@/theme/theme";

import { DailyDone } from "./DailyDone";
import { QuizBar } from "./DailyFrame";
import { DailySay } from "./DailySay";
import { dailyQuery } from "./dailyStatus";

/**
 * The daily challenge's quiz, for a signed-in account (round 60, option A,
 * board Dl60APhone): a Multiple choice duel on Normal, target to base, over
 * the set of the UTC day `day` (the server's, read on arrival), each item's
 * meaning picked from four, one per row, ending on DAILY DONE. Its run is
 * recorded as the web's quiz run is, so it goes into word history, where the
 * server counts it for the day and the streak; it keeps no best score. In a
 * browser Escape is BACK on the ready screen and at the end, never in a
 * round, as on the website.
 */
export function DailyQuiz({
  pack,
  day,
  onBack,
  onDone,
}: {
  pack: LanguagePack;
  day: string;
  /** BACK mid-run: the screen the player came from. */
  onBack: () => void;
  /** BACK once the run is over: the hub, leaving the finished daily out of history. */
  onDone: () => void;
}) {
  const packId = pack.meta.id;
  const daily = { day };
  const { state, fuseLit, start, submit, onSaveStep } = useSoloDuel(
    pack,
    multipleChoiceRules,
    DAILY_OPTS,
    null,
    { daily },
  );

  useSaveDuel(
    {
      packId,
      minigameId: multipleChoiceRules.id,
      direction: duelDirection(multipleChoiceRules.id, DAILY_OPTS.direction),
      daily,
    },
    state,
    onSaveStep,
  );
  // Read again once the run is in (`duelToSave`), so this is the streak after it.
  const { data, isError, isPaused } = useQuery(dailyQuery(packId));
  const isAfter = state.save === "done" && !unanswered({ isError, isPaused });
  const load =
    state.save === null
      ? undefined
      : { status: isAfter ? (data?.status ?? null) : null };

  const over = state.phase === "gameOver";
  const leave = over ? onDone : onBack;
  const count = !over && <ItemCount state={state} />;
  const wide = useWide() !== null;
  const escape = leavesOnEscape(state.phase);

  // A desktop bar's BACK has its own.
  useKey("Escape", leave, escape && !wide);

  return (
    <Screen game>
      <DuelFrame
        jolt={state.hurtKey}
        onBack={leave}
        status={count}
        bar={<QuizBar onBack={leave} escape={escape} status={count} />}
      >
        <Hud state={state} />
        {over ? (
          <DailyDone state={state} pack={pack} load={load} onBack={onDone} />
        ) : (
          <QuizBoard
            state={state}
            pack={pack}
            fuseLit={fuseLit}
            onStart={start}
            onSubmit={submit}
          />
        )}
      </DuelFrame>
      {state.hurtKey > 0 && <HurtFlash key={state.hurtKey} />}
    </Screen>
  );
}

/** The board under the HUD before DAILY DONE: the prompt with its speaker, and the meanings in their strip. */
function QuizBoard({
  state,
  pack,
  fuseLit,
  onStart,
  onSubmit,
}: {
  state: DuelState;
  pack: LanguagePack;
  fuseLit: number;
  onStart: () => void;
  onSubmit: ControlsProps["onSubmit"];
}) {
  const board = useBoardStyles();

  return (
    <Zoomed style={styles.play}>
      <PromptBoard
        state={state}
        pack={pack}
        fuseLit={fuseLit}
        onStart={onStart}
        beside={
          <DailySay
            key={state.round.promptId}
            round={state.round}
            target={pack.meta.target}
          />
        }
      />
      <View style={[styles.strip, board?.strip]}>
        <DailyChoices
          round={state.round}
          phase={state.phase}
          outcome={state.outcome}
          onSubmit={onSubmit}
        />
      </View>
    </Zoomed>
  );
}

/** The four meanings, one per row or a desktop's two by two, as one named group (the web's). */
function DailyChoices(props: ControlsProps) {
  const t = useTranslations();

  return (
    <View {...groupProps(t("daily.choicesAria"))}>
      <ChoiceControls {...props} column />
    </View>
  );
}

/** "3 / 5": the item on screen of the day's set, in the HUD row beside the sound button. */
function ItemCount({ state }: { state: DuelState }) {
  const t = useTranslations();
  const wide = useWide() !== null;
  const item = { n: dailyItemNumber(state), total: state.dailyTotal ?? 0 };

  return (
    <View {...imageProps(t("daily.itemAria", item))}>
      <Text style={[styles.count, wide && styles.wideCount]}>
        {t("daily.itemCount", item)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // "3 / 5": the item on screen of the day's set.
  // In the HUD row beside the sound button, on the light board.
  count: {
    fontFamily: fonts.pixel,
    fontSize: 17,
    letterSpacing: 2,
    color: colors.muted,
  },
  // In the bar, on the dark grid.
  wideCount: {
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    color: colors.board,
  },
  play: { flex: 1 },
  strip: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: colors.strip,
    borderTopWidth: BORDER,
    borderColor: colors.ink,
  },
});
