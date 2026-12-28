import type { LangText } from "@fluency-arcade/core/game/types";
import type { CSSProperties } from "react";

import styles from "./reading.module.css";

/**
 * A word's text, with its reading in small text under it when it has one
 * (furigana-style ruby). Goes inside an element that sets `lang`.
 */
export function WordWithReading({
  text,
  reading,
}: {
  text: string;
  reading?: string;
}) {
  if (!reading) {
    return text;
  }

  return (
    <ruby className={styles.ruby}>
      {text}
      <rp>(</rp>
      <rt className={styles.reading}>{reading}</rt>
      <rp>)</rp>
    </ruby>
  );
}

/** Inline text tagged with its language and direction, and its reading under it if it has one. */
export function LangSpan({
  t,
  className,
  style,
}: {
  t: LangText;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span lang={t.lang} dir={t.dir} className={className} style={style}>
      <WordWithReading text={t.text} reading={t.reading} />
    </span>
  );
}

export function wordBreakStyle(t: Pick<LangText, "wordBreak">): CSSProperties {
  return { wordBreak: t.wordBreak ?? "normal" };
}
