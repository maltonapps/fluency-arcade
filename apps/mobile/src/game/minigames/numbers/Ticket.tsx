import { CLOCK_ROWS, TICK_ROWS } from "@fluency-arcade/core/config/pixelArt";
import { numberKindOf } from "@fluency-arcade/core/game/minigames/numbers/numberPrompts";
import type { Outcome, Phase, Round } from "@fluency-arcade/core/game/types";
import { type ReactNode, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelArt } from "@/components/ui/PixelArt";
import type { ControlsProps } from "@/game/controlsProps";
import { stepRange } from "@/lib/pixelSteps";
import { useAnnounce } from "@/lib/useAnnounce";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { useSpriteClock } from "@/lib/useSpriteClock";
import { BORDER, colors, fonts } from "@/theme/theme";

import { ChoiceControls } from "../shared/ChoiceControls";
import { AnswerBoxes, Cells } from "./AnswerBoxes";
import { TicketFrame } from "./TicketFrame";

/** The VOID line's clock and tick: 16 points, as the web's. */
const ICON_PX = 2;

/** A ticket's number: the round's, from 01. */
const ticketNo = (roundNo: number) => String(roundNo + 1).padStart(2, "0");

/** Printed PAID, the ticket lifts to the traveller (the web's `lift`). */
const LIFT = { ms: 360, steps: 4, y: -24 };

/** The four blank answers of EASY's ready ticket: shown blank before the first round. */
const BLANK_PICKS = ["1", "2", "3", "4"];

/**
 * The ready screen's ticket in the printer: blank and greyed out, ANSWER
 * WHAT THEY ASK FOR, with the boxes or, given EASY's `sample` round (#1248),
 * four blank answers side by side, one row as tall as the boxes, so
 * stepping the difficulty moves nothing on the ready screen.
 */
export function BlankTicket({ sample }: { sample: Round | null }) {
  const t = useTranslations();

  return (
    <TicketFrame
      stub={t("numbers.ticket")}
      no={t("numbers.ticketNo", { n: ticketNo(0) })}
      ask={t("numbers.readyAsk")}
      blank
    >
      {sample ? (
        <View style={styles.picks}>
          <ChoiceControls
            round={{ ...sample, options: BLANK_PICKS }}
            phase="idle"
            outcome={null}
            onSubmit={() => undefined}
            compact
            oneRow
          />
        </View>
      ) : (
        <Cells kind="time" shown="" next={null} />
      )}
    </TicketFrame>
  );
}

/**
 * The round's ticket (round 63, `Tk63Tickets`): the stub shows the kind and
 * the ticket's number, the line the question (not while `folded`, the
 * keyboard up on a short phone, #1173), then the answer boxes, or
 * at EASY four answers (#1248). A right
 * answer prints it PAID and lifts it to the traveller; a miss makes it VOID,
 * with what it was under it, after TOO SLOW on a time-out (round 68). The
 * screen reader hears "Right" or "Wrong, it was 03:45".
 */
export function Ticket({
  round,
  roundNo,
  phase,
  outcome,
  onSubmit,
  folded,
}: {
  round: Round;
  roundNo: number;
  phase: Phase;
  outcome: Outcome | null;
  onSubmit: (answer: string) => void;
  folded: boolean;
}) {
  const t = useTranslations();
  const kind = numberKindOf(round);
  const paid =
    outcome && phase !== "playing" ? outcome.reason === "correct" : null;
  const said =
    paid === null
      ? undefined
      : paid
        ? t("numbers.right")
        : t("numbers.wrong", { answer: round.reveal.text });

  useAnnounce(said);

  return (
    <View style={styles.spot}>
      <Lift on={paid === true}>
        <TicketFrame
          stub={t(`numbers.kinds.${kind}`)}
          no={t("numbers.ticketNo", { n: ticketNo(roundNo) })}
          ask={folded ? undefined : t(`numbers.asks.${kind}`)}
        >
          <TicketAnswer
            round={round}
            roundNo={roundNo}
            phase={phase}
            outcome={outcome}
            onSubmit={onSubmit}
          />
          {paid !== null && !round.options && <Stamp paid={paid} said={said} />}
        </TicketFrame>
        {paid !== null && round.options && (
          <Stamp paid={paid} said={said} above />
        )}
      </Lift>
      {paid === false && (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.itWas, folded && styles.foldedItWas]}
        >
          {outcome?.reason === "timeout" && (
            <View style={styles.tooSlow}>
              <PixelArt rows={CLOCK_ROWS} px={ICON_PX} color={colors.muted} />
              <Text style={styles.itWasText}>{t("tooSlowShort")}</Text>
            </View>
          )}
          <PixelArt rows={TICK_ROWS} px={ICON_PX} color={colors.muted} />
          <Text style={styles.itWasText}>
            {t.rich("numbers.itWas", {
              answer: round.reveal.text,
              b: (chunks) => <Text style={styles.answer}>{chunks}</Text>,
            })}
          </Text>
        </View>
      )}
    </View>
  );
}

/** The ticket's answer row: the boxes the digits are typed in, or at EASY (#1248) four answers of the round's kind, two by two, picked by a tap. */
function TicketAnswer({
  roundNo,
  ...controls
}: ControlsProps & { roundNo: number }) {
  const t = useTranslations();

  return controls.round.options ? (
    <View
      role="group"
      aria-label={t(`numbers.answerLabel.${numberKindOf(controls.round)}`)}
      style={[styles.picks, styles.badgeRoom]}
    >
      <ChoiceControls {...controls} compact />
    </View>
  ) : (
    <AnswerBoxes {...controls} roundNo={roundNo} />
  );
}

/**
 * PAID or VOID, stamped over the question, or at EASY (#1248) `above`
 * it on the ticket's top edge, so it covers neither the question nor an
 * answer.
 * Read out as `said`.
 */
function Stamp({
  paid,
  said,
  above = false,
}: {
  paid: boolean;
  said: string | undefined;
  above?: boolean;
}) {
  const t = useTranslations();

  return (
    <View
      accessible
      accessibilityLabel={said}
      accessibilityLiveRegion="polite"
      style={[
        styles.stamp,
        above ? styles.aboveTicket : styles.onEdge,
        !paid && styles.void,
      ]}
    >
      <Text style={[styles.stampText, !paid && styles.voidText]}>
        {t(paid ? "numbers.paid" : "numbers.void")}
      </Text>
    </View>
  );
}

/**
 * Lifts its ticket to the traveller once `on`, in steps; at once with
 * Reduce Motion. Always the same wrapper, so the answer field inside keeps
 * its focus and the keyboard stays up.
 */
function Lift({ on, children }: { on: boolean; children: ReactNode }) {
  const still = useReduceMotion();
  const [lifted, setLifted] = useState(false);

  // The next round's ticket starts down.
  if (!on && lifted) {
    setLifted(false);
  }

  const clock = useSpriteClock({
    ms: LIFT.ms,
    still: still || !on,
    once: true,
    onEnd: () => setLifted(true),
  });
  const translateY = !on
    ? 0
    : lifted || still
      ? LIFT.y
      : clock.interpolate(stepRange(LIFT.steps, 0, LIFT.y));

  return (
    <Animated.View style={{ transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  spot: { alignSelf: "stretch" },
  picks: { alignSelf: "stretch" },
  // With the ticket's own gap, a judged pick's badge stays clear of the question over it.
  badgeRoom: { paddingTop: 6 },
  stamp: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: colors.board,
    borderWidth: BORDER,
    borderColor: colors.playerInk,
  },
  onEdge: { position: "absolute", top: -18, right: 19 },
  // EASY's (#1248): on the ticket's top edge, above the question, so it covers neither the question nor an answer in any language.
  aboveTicket: {
    position: "absolute",
    bottom: "100%",
    right: 19,
    marginBottom: -BORDER,
  },
  void: { borderColor: colors.rivalInk },
  stampText: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 3,
    color: colors.playerInk,
  },
  voidText: { color: colors.rivalInk },
  // TOO SLOW with its clock, then the tick and IT WAS, as on the web.
  itWas: {
    position: "absolute",
    top: "100%",
    right: 0,
    left: 0,
    marginTop: 10,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  // Folded, the ticket is narrower than the line: it runs left, under the icons, not off the screen.
  foldedItWas: { justifyContent: "flex-end" },
  tooSlow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginRight: 8,
  },
  itWasText: {
    fontFamily: fonts.pixelBold,
    fontSize: 14,
    letterSpacing: 1,
    color: colors.muted,
  },
  // The right answer in green, in the words font (round 68).
  answer: {
    fontFamily: fonts.words,
    fontSize: 20,
    letterSpacing: 0,
    color: colors.playerInk,
  },
});
