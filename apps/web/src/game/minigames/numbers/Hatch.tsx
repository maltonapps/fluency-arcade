"use client";

import { FUSE_SEGMENTS } from "@fluency-arcade/core/config/game";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { numberKindOf } from "@fluency-arcade/core/game/minigames/numbers/numberPrompts";
import {
  type Traveller,
  travellerFace,
} from "@fluency-arcade/core/game/minigames/numbers/ticketOffice";
import type { LangText, NumberKind } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";

import {
  LangSpan,
  wordBreakStyle,
} from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { ListenIcon } from "../../../components/icons/ListenIcon";
import { useReplayKeys } from "../listening/ListeningReplay";
import { SlowerIcon } from "../listening/SlowerIcon";
import { useSpokenWord } from "../listening/useSpokenWord";
import { TravellerSprite } from "./Platform";

import styles from "./ticketOffice.module.css";

/** The patience bar's segments: two of the fuse's each. */
const PATIENCE = FUSE_SEGMENTS / 2;

/** Patience left at or under this many segments shows red. */
const PATIENCE_LOW = 3;

/**
 * The traveller at the kiosk's window for one round: they walk up from the queue and
 * ask aloud, their speech bubble is REPLAY beside SLOWER (#867; or, with no
 * voice for the language, the words), under the words written out for a pack
 * with number spelling (#878), and their patience under it is the fuse.
 * Space says it again while the boxes are empty, and S always says it
 * slower, as the answer is digits. Once the
 * round is over the bubble shows what they said, and they hop when served or
 * go cross. Mounted once per round, so each round is said afresh.
 */
export function Hatch({
  state,
  fuseLit,
  who,
  walkUp,
  onSpoken,
}: {
  state: DuelState;
  fuseLit: number;
  who: Traveller;
  /** They walk up from the queue; the first is already at the window. */
  walkUp: boolean;
  onSpoken: () => void;
}) {
  const { round, phase, outcome, promptSpoken } = state;
  const { prompt } = round;
  const kind = numberKindOf(round);
  // A sum is shown with + and − but said in the pack's words (#964).
  const { speaking, say, saySlower, voiceless } = useSpokenWord(
    round.said ?? prompt,
    onSpoken,
  );
  const live = phase === "playing";
  const canSay = live && !voiceless;
  const face = travellerFace({ phase, outcome, speaking, fuseLit });
  const said = outcome && !live ? outcome.reason : null;

  useReplayKeys(canSay, say, saySlower, "always");

  return (
    <>
      {walkUp ? (
        <span className={`${styles.atWindow} ${styles.walkingIn}`}>
          <TravellerSprite who={who} face="walk" className={styles.walkingUp} />
          <span className={styles.arrived}>
            <TravellerSprite who={who} face={face} />
          </span>
        </span>
      ) : (
        <span className={styles.atWindow}>
          <TravellerSprite who={who} face={face} />
        </span>
      )}
      <div
        className={`${styles.bubble} ${round.written ? styles.spelled : ""}`}
      >
        {said ? (
          <LangSpan
            t={prompt}
            className={`${styles.say} ${styles.words} ${said === "correct" ? styles.hit : styles.miss}`}
            style={wordBreakStyle(prompt)}
          />
        ) : (
          <>
            {round.written && (
              <LangSpan
                t={prompt}
                className={`${styles.say} ${styles.words} ${styles.written}`}
                style={wordBreakStyle(prompt)}
              />
            )}
            {/* With no voice, written words need no REPLAY standing in for them. */}
            {!(voiceless && round.written) && (
              <Sayings
                prompt={prompt}
                kind={kind}
                speaking={speaking}
                voiceless={voiceless}
                canSay={canSay}
                say={say}
                saySlower={saySlower}
              />
            )}
            <Patience lit={fuseLit} waiting={!promptSpoken} />
          </>
        )}
      </div>
    </>
  );
}

/**
 * The speech bubble while the round is live: REPLAY beside SLOWER, or with
 * no voice for the language, the words in REPLAY's place and no SLOWER.
 */
function Sayings({
  prompt,
  kind,
  speaking,
  voiceless,
  canSay,
  say,
  saySlower,
}: {
  prompt: LangText;
  kind: NumberKind;
  speaking: boolean;
  voiceless: boolean;
  canSay: boolean;
  say: () => void;
  saySlower: () => void;
}) {
  const t = useTranslations();

  return (
    <div className={styles.sayings}>
      <Button
        silent
        className={`${styles.say} ${voiceless ? styles.words : ""}`}
        aria-label={voiceless ? undefined : t(`numbers.replayAria.${kind}`)}
        aria-disabled={!canSay}
        // A click keeps the answer boxes focused, so the player types straight on.
        onMouseDown={(e) => e.preventDefault()}
        onClick={canSay ? say : undefined}
      >
        {voiceless ? (
          <LangSpan t={prompt} style={wordBreakStyle(prompt)} />
        ) : (
          <ListenIcon saying={speaking} className={styles.speaker} />
        )}
      </Button>
      {!voiceless && (
        <Button
          silent
          className={`${styles.say} ${styles.slower}`}
          aria-label={t("listening.slowerAria")}
          aria-disabled={!canSay}
          onMouseDown={(e) => e.preventDefault()}
          onClick={canSay ? saySlower : undefined}
        >
          <SlowerIcon className={styles.speaker} />
        </Button>
      )}
    </div>
  );
}

/** The traveller's patience: the fuse, ten segments running down from the right, outlined until the prompt has been said once. */
function Patience({ lit, waiting }: { lit: number; waiting: boolean }) {
  const t = useTranslations();

  const on = Math.ceil(lit / 2);

  return (
    <div
      className={`${styles.patience} ${on <= PATIENCE_LOW ? styles.low : ""} ${waiting ? styles.waiting : ""}`}
      role="meter"
      aria-label={t("timeLeftAria")}
      aria-valuemin={0}
      aria-valuemax={FUSE_SEGMENTS}
      aria-valuenow={lit}
    >
      {Array.from({ length: PATIENCE }, (_, i) => (
        <span key={i} className={i < on ? styles.on : undefined} />
      ))}
    </div>
  );
}
