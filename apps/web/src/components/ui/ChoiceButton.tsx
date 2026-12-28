import type { ChoiceMark } from "@fluency-arcade/core/game/minigames/shared/choiceMark";
import type { Ref } from "react";

import {
  Button,
  type ButtonProps,
} from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { CrossIcon, TickIcon } from "../icons/MarkIcons";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

const MARK_CLASS: Record<ChoiceMark, string> = {
  right: u.choiceRight,
  wrong: u.choiceWrong,
  reveal: u.choiceReveal,
};

/**
 * One option of a pick-one prompt (Gap Guard): a white tile in the words
 * font with its number key in the corner. `mark` colours it once judged
 * (round 68): a wrong pick struck on red with a cross, the right answer
 * shown beside it green with a tick.
 * Silent: the answer's own duel sound plays instead of a click.
 */
export function ChoiceButton({
  keyNumber,
  mark,
  className,
  keyClassName,
  textRef,
  children,
  ...props
}: Omit<ButtonProps, "variant"> & {
  keyNumber: number;
  mark?: ChoiceMark;
  /** Listening draws the number as a badge beside the text instead of in the corner. */
  keyClassName?: string;
  /** For a row that sizes its options to fit (useFitText): the words' own box, the same element through every mark. */
  textRef?: Ref<HTMLSpanElement>;
}) {
  const words = mark === "wrong" ? <s>{children}</s> : children;

  return (
    <Button
      silent
      className={`${u.choice} ${mark ? MARK_CLASS[mark] : ""} ${className ?? ""}`}
      {...props}
    >
      <span className={keyClassName ?? u.choiceKey} aria-hidden="true">
        {keyNumber}
      </span>
      {textRef ? (
        <span ref={textRef} className={u.choiceText}>
          {words}
        </span>
      ) : (
        words
      )}
      {(mark === "wrong" || mark === "reveal") && (
        <span className={u.choiceBadge} aria-hidden="true">
          {mark === "wrong" ? (
            <CrossIcon className={u.choiceBadgeIcon} />
          ) : (
            <TickIcon className={u.choiceBadgeIcon} />
          )}
        </span>
      )}
    </Button>
  );
}
