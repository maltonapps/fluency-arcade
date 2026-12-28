"use client";

import type { LangText } from "@fluency-arcade/core/game/types";
import { useRef } from "react";

import { useFitText } from "@/lib/useFitText";

import { WordWithReading } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import r from "./roadSigns.module.css";

/** The room a sign's word has: the scene's width less the board's margins, edge and padding, and a pixel for rounding. */
function wordRoom(board: HTMLElement | null): number {
  const scene = board?.closest<HTMLElement>(`.${r.stage}`);

  if (!board || !scene) {
    return 0;
  }

  const { paddingLeft, paddingRight, borderLeftWidth, borderRightWidth } =
    getComputedStyle(board);

  return (
    scene.clientWidth -
    2 * SIGN_MARGIN -
    parseFloat(paddingLeft) -
    parseFloat(paddingRight) -
    parseFloat(borderLeftWidth) -
    parseFloat(borderRightWidth) -
    1
  );
}

/** The scene's width a sign's board leaves clear each side, in px (`--sign-margin`). */
const SIGN_MARGIN = 16;

/**
 * A road sign (#1318): a white board on a grey post with a red and white
 * band. With a `word` it rides in, stands for the sign time and is whisked
 * off (`--sign-ms`); with none it waits blank at the scene's right edge.
 * The board grows with its word up to the scene's width, and the word
 * shrinks to fit past that. HARD's second sign has a gold edge.
 */
export function Sign({
  word,
  second = false,
}: {
  /** The round's prompt: the word, with its reading under it where it has one. Null for the blank sign before GO. */
  word: LangText | null;
  second?: boolean;
}) {
  const boardRef = useRef<HTMLSpanElement>(null);
  const wordRef = useRef<HTMLSpanElement>(null);

  useFitText(
    () => (wordRef.current ? [wordRef.current] : []),
    () => wordRoom(boardRef.current),
    [word?.text],
  );

  return (
    <div
      className={`${r.sign} ${word ? r.signPassing : r.signWaiting}`}
      aria-hidden={word ? undefined : "true"}
    >
      <span
        ref={boardRef}
        className={`${r.signBoard} ${second ? r.signSecond : ""}`}
      >
        {word && (
          <span
            ref={wordRef}
            className={r.signWord}
            lang={word.lang}
            dir={word.dir}
          >
            <WordWithReading text={word.text} reading={word.reading} />
          </span>
        )}
      </span>
      <span className={r.signPost} aria-hidden="true" />
    </div>
  );
}
