"use client";

import type { Tapped } from "@fluency-arcade/core/features/red-pen/redPenRun";
import type { LangText, PenSentence } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";

import { useFitHeight } from "@/lib/useFitText";

import { wordBreakStyle } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { numberKey } from "@fluency-arcade/web-ui/lib/keys.ts";
import { useArrowFocus } from "@fluency-arcade/web-ui/lib/useArrowFocus.ts";

import { KeyTag } from "../duel/ReadyStart";

import game from "../duel/game.module.css";
import p from "./redPen.module.css";

/** Sizes tried for a sentence's tiles until it fits its three rows; the last keeps a long word readable. */
const TILE_STEPS = [1, 0.9, 0.8, 0.7] as const;

/** One word of the sentence: a chalk tile, with the red ring and the right form over it once shown wrong, or the cross of a wrong tap. */
function PenTile({
  text,
  index,
  wrong,
  crossed,
  fixing,
  live,
  onTap,
}: {
  text: string;
  index: number;
  /** Set once the wrong tile is shown: what it should read. */
  wrong: string | null;
  crossed: boolean;
  /** HARD's fix step: the wrong tile's text is red on paper while its fix is picked, never struck. */
  fixing: boolean;
  live: boolean;
  onTap: (index: number) => void;
}) {
  const t = useTranslations();

  return (
    <Button
      silent
      className={`${p.tile} ${fixing ? p.tileFixing : ""}`}
      aria-disabled={!live}
      aria-keyshortcuts={String(index + 1)}
      onClick={() => onTap(index)}
    >
      <KeyTag name={String(index + 1)} />
      {text}
      {wrong !== null && (
        <>
          <span className={p.ring} aria-hidden="true" />
          {!fixing && (
            <span className={p.rightForm}>
              <span className={game.srOnly}>{t("redPen.shouldBe")}</span>
              {wrong}
            </span>
          )}
        </>
      )}
      {crossed && (
        <span className={p.cross}>
          <span className={game.srOnly}>{t("redPen.youTapped")}</span>
        </span>
      )}
    </Button>
  );
}

/** The sentence's tiles in order: tapped by click, by their number keys 1 to 8, or reached by Tab and the arrow keys. */
export function PenTiles({
  pen,
  lang,
  shown,
  tapped,
  fixing,
  live,
  roundKey,
  onTap,
}: {
  pen: PenSentence;
  lang: LangText;
  /** Whether the wrong tile is shown: after the outcome, and during HARD's fix. */
  shown: boolean;
  tapped: Tapped | null;
  fixing: boolean;
  live: boolean;
  /** Changes with each sentence dealt: focus goes to its first tile. */
  roundKey: number;
  onTap: (index: number) => void;
}) {
  const t = useTranslations();
  const rowRef = useRef<HTMLDivElement>(null);
  const tapFromEffect = useEffectEvent(onTap);

  useArrowFocus(rowRef);
  useFitHeight(rowRef, [roundKey, pen.tiles.length], TILE_STEPS);

  useEffect(() => {
    if (live) {
      rowRef.current
        ?.querySelector<HTMLButtonElement>("button")
        ?.focus({ preventScroll: true });
    }
  }, [live, roundKey]);

  // A layout effect, so the number keys listen from the commit that shows
  // the sentence (#1199).
  useLayoutEffect(() => {
    if (!live) {
      return;
    }

    const onKey = (e: KeyboardEvent) => {
      const n = numberKey(e, Math.min(pen.tiles.length, 9));

      if (n !== undefined) {
        tapFromEffect(n - 1);
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [live, pen.tiles.length]);

  return (
    <div
      ref={rowRef}
      role="group"
      aria-label={t("redPen.sentenceAria")}
      className={p.tiles}
      lang={lang.lang}
      dir={lang.dir}
      style={wordBreakStyle(lang)}
    >
      {/* Index keys: a sentence's tiles keep their order. */}
      {pen.tiles.map((text, i) => (
        <PenTile
          key={i}
          text={text}
          index={i}
          wrong={shown && pen.wrong?.index === i ? pen.wrong.right : null}
          crossed={shown && tapped === i && pen.wrong?.index !== i}
          fixing={fixing && pen.wrong?.index === i}
          live={live}
          onTap={onTap}
        />
      ))}
    </div>
  );
}
