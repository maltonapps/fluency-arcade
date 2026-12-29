import { useArrowFocus } from "@/lib/useArrowFocus";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useWide } from "@/lib/WideScreen";

/**
 * Where a drill's keys start on a desktop. The row of answers itself has
 * the focus as the drill opens, so a second Enter on PRACTISE answers
 * nothing unseen; a later round's first answer has it, where the last pick
 * lost it. The arrows move between the answers.
 */
export function usePickFocus(live: boolean) {
  const wide = useWide() !== null;
  // Before the first answer's, so a drill that opens starts on the row.
  const row = useFirstFocus(wide);
  const first = useFirstFocus(wide && live);

  useArrowFocus(row);

  return { row, first, tabIndex: wide ? (-1 as const) : undefined };
}
