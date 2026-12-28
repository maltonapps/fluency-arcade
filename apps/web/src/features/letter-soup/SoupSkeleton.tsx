import { LETTER_SOUP } from "@fluency-arcade/core/config/letterSoup";
import { initialSoup } from "@fluency-arcade/core/features/letter-soup/soupRun";

import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";

import { Skeleton } from "../../components/Skeleton";
import { ModeBarSkeleton } from "../duel/DuelSkeleton";
import { SoupHud } from "./SoupHud";
import { SoupScene } from "./SoupScene";
import { tableProps } from "./tableProps";

import styles from "../duel/game.module.css";
import s from "./letterSoup.module.css";

/**
 * A Letter soup run's frame while its page loads (#1290), in `LetterSoup`'s
 * classes: the bar (BACK and the sound button), and the board with a fresh
 * run's HUD and stall (`initialSoup`), the pot's outline and its clue
 * blocks. The player's difficulty isn't known yet, so they are the default
 * one's, and the pot has no lid.
 */
export function SoupSkeleton({ t }: { t: Translator }) {
  const fresh = initialSoup(null);
  const { words } = LETTER_SOUP.pots[fresh.difficulty];

  return (
    <Skeleton status={t("nav.loading")}>
      <div
        className={`${styles.screen} ${styles.arcadeScreen} ${styles.edgeScreen} ${s.screen}`}
      >
        <ModeBarSkeleton t={t} />
        <div className={`${styles.board} ${s.board}`}>
          <SoupHud state={fresh} />
          <SoupScene state={fresh} />
          <div {...tableProps(fresh.difficulty)}>
            <div className={s.tableIn}>
              <div className={s.potSlot}>
                <div className={`${s.pot} ${s.potBlank}`}>
                  <div className={s.flames} />
                  <div className={s.broth} />
                </div>
              </div>
              <ol className={s.clues}>
                {Array.from({ length: words }, (_, i) => (
                  <li key={i} className={`${s.clue} ${s.clueBlank}`} />
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </Skeleton>
  );
}
