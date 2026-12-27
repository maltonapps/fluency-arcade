import type { StudySet } from "@fluency-arcade/core/features/study/studySets";
import type { StudyShelf } from "@fluency-arcade/core/features/study/studyShelf";
import type { Topic } from "@fluency-arcade/core/packs/topics";

import { MenuScreen } from "../../components/MenuScreen";
import { MenuAccountCorner } from "../account/AccountCorner";
import { AreaBar } from "../hub/AreaBar";
import { Study } from "./Study";
import { StudyBarExport } from "./StudyBarExport";
import type { LinkedSet } from "./studyDealing";

/**
 * `/study/session` (#764, #1090, #1220): the options board under the shared top bar,
 * whose BACK goes to the Wordbook, with the Anki export beside the
 * corner; a session swaps in its own bar. `shelf` is the account's decks,
 * null for a guest or a failed read.
 */
export function StudyScreen({
  topics,
  shelf,
  linked,
  opening,
  link,
}: {
  /** The topics the pack offers (none: no TOPIC row). */
  topics: readonly Topic[];
  shelf: StudyShelf | null;
  /** Opened on a linked deck: a story mode scene's STUDY step (BACK goes to the scene) or a game over's STUDY MISSED. */
  linked: LinkedSet | null;
  /** The deck a link asks DECK to open on; null for DUE when anything is due, else NEW WORDS. */
  opening: StudySet | null;
  /** The link's deck, scene and missed words: another link opens a fresh board, a refresh of the account's data never does. */
  link: string;
}) {
  return (
    <MenuScreen>
      {/* Next keeps this page's state from one link to the next (Activity): each link gets its own board (#1315). */}
      <Study
        key={link}
        topics={topics}
        shelf={shelf}
        linked={linked}
        opening={opening}
        bar={
          <AreaBar
            screen="study"
            scene={
              linked?.set === "scene"
                ? { back: `/story/${linked.id}` }
                : undefined
            }
            status={<StudyBarExport items={shelf?.items ?? null} />}
            account={<MenuAccountCorner />}
          />
        }
      />
    </MenuScreen>
  );
}
