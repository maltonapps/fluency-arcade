import type { Round } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";
import { type ReactNode, type RefObject, useRef } from "react";

import { useFitHeight } from "@/lib/useFitText";

import { wordBreakStyle } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { useArrowFocus } from "@fluency-arcade/web-ui/lib/useArrowFocus.ts";

import styles from "../sentence-building/sentence.module.css";

/**
 * The words still to place, moved between by the arrow keys. A placed word
 * leaves a dashed space of its own width, so nothing moves. `children`
 * (Sentence building's CHECK) close the last row, wrapping only when it is
 * full (#1305).
 */
export function WordBank({
  round,
  placed,
  live,
  tileRefs,
  onPlace,
  children,
}: {
  round: Round;
  placed: readonly number[];
  live: boolean;
  tileRefs: RefObject<(HTMLButtonElement | null)[]>;
  onPlace: (tile: number) => void;
  children?: ReactNode;
}) {
  const t = useTranslations();

  const ref = useRef<HTMLDivElement>(null);

  useFitHeight(ref, [round]);
  useArrowFocus(ref);

  return (
    <div
      ref={ref}
      className={styles.bank}
      role="group"
      aria-label={t("sentence.tileRow")}
      lang={round.answerLang.code}
      dir={round.answerLang.dir}
      style={wordBreakStyle(round.answerLang)}
    >
      {round.options?.map((word, i) =>
        placed.includes(i) ? (
          <span
            key={i}
            className={`${styles.chip} ${styles.space}`}
            aria-hidden="true"
          >
            {word}
          </span>
        ) : (
          <Button
            key={i}
            ref={(el) => {
              tileRefs.current[i] = el;
            }}
            silent
            className={`${styles.chip} ${styles.tile}`}
            aria-disabled={!live}
            onClick={() => onPlace(i)}
          >
            {word}
          </Button>
        ),
      )}
      {children}
    </div>
  );
}
