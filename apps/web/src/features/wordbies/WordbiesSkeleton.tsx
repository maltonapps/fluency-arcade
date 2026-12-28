import { initialWordbies } from "@fluency-arcade/core/features/wordbies/wordbies";

import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";

import { Skeleton } from "../../components/Skeleton";
import { ModeBarSkeleton } from "../duel/DuelSkeleton";
import { TypedStrip } from "./TypedStrip";
import { WordbiesHud } from "./WordbiesHud";
import { WordbiesScene } from "./WordbiesScene";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

import e from "../duel/enterButton.module.css";
import styles from "../duel/game.module.css";
import w from "./wordbies.module.css";

/**
 * A Wordbies run's frame while its page loads, in `Wordbies`' classes: the
 * bar (BACK and the sound button), and the board with its unseen heading, the
 * run's own HUD and graveyard as a fresh run shows them (`initialWordbies`),
 * and the answer strip with an empty field and ENTER over EASY's unseen
 * four (`TypedStrip`), so it is as tall at every difficulty. Only START, which
 * waits on the pack's words, is missing.
 */
export function WordbiesSkeleton({ t }: { t: Translator }) {
  const fresh = initialWordbies();

  return (
    <Skeleton status={t("nav.loading")}>
      <div className={`${styles.screen} ${styles.arcadeScreen} ${w.screen}`}>
        <ModeBarSkeleton t={t} />
        <div className={`${styles.board} ${w.board}`}>
          <h1 className={styles.srOnly}>{t("wordbies.name")}</h1>
          <WordbiesHud state={fresh} />
          <WordbiesScene state={fresh} label={t("wordbies.sceneAria")} />
          <TypedStrip running={false}>
            <div className={w.typeRow}>
              <span
                data-focus-field
                className={`${styles.answerField} ${w.field}`}
              >
                <input
                  className={`${u.textInput} ${styles.answerInput}`}
                  disabled
                />
              </span>
              <button
                type="button"
                className={`${u.button} ${u.outlined} ${e.enterKey}`}
                disabled
              >
                {t("wordbies.enterKey")}
              </button>
            </div>
          </TypedStrip>
        </div>
      </div>
    </Skeleton>
  );
}
