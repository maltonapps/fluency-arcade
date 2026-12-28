"use client";

import { WORDBIES } from "@fluency-arcade/core/config/game";
import {
  arrivesAt,
  type Fallen,
  type Reached,
  walkedAt,
  type Wordbie,
  type WordbiesState,
} from "@fluency-arcade/core/features/wordbies/wordbies";
import { inDanger } from "@fluency-arcade/core/features/wordbies/wordbiesDanger";
import {
  heldTag,
  hintAt,
  knockoutPoints,
} from "@fluency-arcade/core/features/wordbies/wordbiesHints";
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Stik } from "@fluency-arcade/web-ui/features/coach/Stik.tsx";

import w from "./wordbies.module.css";

/** A walk's frames on the sprite sheet take this long each; the Wordbie steps forward once a frame. */
const WALK_FRAME_MS = 160;

/** Where a held Wordbie stands and how high its tag sits: `--x` of its walk still to go at `at`. */
const heldStyle = (wordbie: Wordbie, at: number) =>
  ({
    "--x": 1 - Math.min(1, (at - wordbie.spawnAt) / wordbie.walkMs),
    "--level": wordbie.tagLevel,
    "--levels-above": WORDBIES.tagLevels - 1 - wordbie.tagLevel,
  }) as CSSProperties;

/**
 * A Wordbie walking at Stik: its CSS walk runs from the scene's right edge to
 * Stik over its walk time, started `walked` ms in (`walkedAt`, read once
 * when it mounts, so a later render doesn't move the walk's start). It is
 * paused with the scene, and remounted when the run comes back, so a hidden
 * tab that kept the walk going can't put it ahead of the run clock, and one
 * drawn late stands where the run says (#1114). From half its walk its tag
 * fills in its answer under the prompt (`hint`, null until a letter shows).
 */
function Walker({
  wordbie,
  walked,
  closest,
  hint,
}: {
  wordbie: Wordbie;
  walked: number;
  closest: boolean;
  hint: string | null;
}) {
  const [startedIn] = useState(walked);
  const style = {
    "--walked": `${startedIn}ms`,
    "--walk": `${wordbie.walkMs}ms`,
    "--steps": Math.round(wordbie.walkMs / WALK_FRAME_MS),
    "--level": wordbie.tagLevel,
    "--levels-above": WORDBIES.tagLevels - 1 - wordbie.tagLevel,
  } as CSSProperties;

  return (
    <li className={`${w.walker} ${closest ? w.closest : ""}`} style={style}>
      <span className={w.tag}>
        <LangSpan t={wordbie.round.prompt} />
        {hint !== null && (
          <span
            lang={wordbie.round.reveal.lang}
            dir={wordbie.round.reveal.dir}
            className={w.hint}
          >
            {hint}
          </span>
        )}
      </span>
      <span className={w.wordbie} aria-hidden="true" />
    </li>
  );
}

/** One of the room lengths the walkers' list computes (`--room-walk`, ...), in pixels. */
const roomPx = (style: CSSStyleDeclaration, name: string) =>
  Number.parseFloat(style.getPropertyValue(name));

/** A Wordbie just knocked out, held where it stood: its answer on a teal tag (only its word with PICK, `heldTag`), its points (+0 once letters showed; none when a wrong pick cleared it), and its knockout frames. */
function Knockout({ fallen: { wordbie, at, wrong } }: { fallen: Fallen }) {
  return (
    <li
      className={`${w.walker} ${w.fallen}`}
      style={heldStyle(wordbie, at)}
      aria-hidden="true"
    >
      <LangSpan t={heldTag(wordbie)} className={`${w.tag} ${w.tagHit}`} />
      {!wrong && (
        <span className={w.plusOne}>+{knockoutPoints(wordbie, at)}</span>
      )}
      <span className={`${w.wordbie} ${w.knockout}`} />
    </li>
  );
}

/** A Wordbie that just reached Stik, held where it reached him: its answer on a red tag (only its word with PICK, `heldTag`), then it fades. */
function Miss({ reached: { wordbie, at } }: { reached: Reached }) {
  const style = {
    ...heldStyle(wordbie, at),
    "--miss-tag": `${WORDBIES.missTagMs}ms`,
  } as CSSProperties;

  return (
    <li
      className={`${w.walker} ${w.fallen} ${w.missed}`}
      style={style}
      aria-hidden="true"
    >
      <LangSpan t={heldTag(wordbie)} className={`${w.tag} ${w.tagMiss}`} />
      <span className={w.wordbie} aria-hidden="true" />
    </li>
  );
}

/**
 * The graveyard (round 53, option A): Stik at the left, the Wordbies walking
 * in from the right with their words on paper tags (the closest one's edged
 * red), the ones just knocked out and the ones that just reached Stik. `overlay` sits over it: the
 * countdown or the WAVE band. Everything stops while the run is paused.
 * Whenever its size changes it sends its walk, a Wordbie and its widest tag
 * (`onRoom`), so they never overlap on a narrow phone (#1115).
 */
export function WordbiesScene({
  state,
  label,
  overlay,
  onRoom,
}: {
  state: WordbiesState;
  label: string;
  overlay?: ReactNode;
  /** None in the skeleton, which plays no run. */
  onRoom?: (walk: number, wordbie: number, tag: number) => void;
}) {
  const walkersRef = useRef<HTMLUListElement>(null);
  const sendRoom = useEffectEvent((walkers: HTMLUListElement) => {
    const style = getComputedStyle(walkers);

    onRoom?.(
      roomPx(style, "--room-walk"),
      roomPx(style, "--room-wordbie"),
      roomPx(style, "--room-tag"),
    );
  });

  useEffect(() => {
    const walkers = walkersRef.current;

    if (!walkers) {
      return;
    }

    const observer = new ResizeObserver(() => sendRoom(walkers));

    observer.observe(walkers);

    return () => observer.disconnect();
  }, []);

  const closest = state.walking
    .toSorted((a, b) => arrivesAt(a) - arrivesAt(b))
    .at(0);
  const banded = state.bandUntil !== null;

  return (
    <div className={`${w.scene} ${state.pausedAt !== null ? w.paused : ""}`}>
      {/* Stik trembles while a Wordbie is close; his own frames run on the sprite inside. */}
      <span className={`${w.stik} ${inDanger(state) ? w.trembling : ""}`}>
        <Stik
          key={banded ? `wave-${state.wave}` : `hurt-${state.hurtKey}`}
          pose={banded ? "right" : state.hurtKey > 0 ? "miss" : "idle"}
        />
      </span>
      <ul ref={walkersRef} className={w.walkers} aria-label={label}>
        {state.fallen.map((f) => (
          <Knockout key={`ko-${f.wordbie.id}`} fallen={f} />
        ))}
        {state.reached.map((r) => (
          <Miss key={`miss-${r.wordbie.id}`} reached={r} />
        ))}
        {state.walking.map((b) => (
          <Walker
            key={`${b.id}-${state.resumedAt ?? 0}`}
            wordbie={b}
            walked={walkedAt(state, b)}
            closest={b === closest}
            hint={hintAt(b, state.clockAt)}
          />
        ))}
      </ul>
      {overlay}
    </div>
  );
}
