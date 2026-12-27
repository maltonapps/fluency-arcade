/** The Wordbook's PRACTISE, on its DUE count (#1414). */
import type { LanguagePack } from "../../packs/types.ts";
import { dueHandOff } from "../study/studyOptions.ts";
import { askableIn, type DueItem, duePractice } from "./dueToday.ts";

/**
 * Where PRACTISE opens study mode, given every DUE item: on DUE when
 * anything is due, with the direction handed over (`dueHandOff`), else on
 * NEW WORDS with the remembered direction left alone. The deck in the link
 * also gives each its own options board, so one left on DUE isn't shown
 * again once nothing is due.
 */
export const practiseLink = (
  pack: LanguagePack,
  due: readonly DueItem[],
): {
  deck: "due" | "new";
  handOff: ReturnType<typeof dueHandOff> | null;
} =>
  due.length === 0
    ? { deck: "new", handOff: null }
    : {
        deck: "due",
        handOff: dueHandOff(
          duePractice(due, (kind, ids) => askableIn(pack, kind, ids)).kind,
        ),
      };
