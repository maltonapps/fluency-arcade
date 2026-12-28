import { DAILY_ITEMS } from "@fluency-arcade/core/config/game";

import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";

import { Skeleton } from "../../components/Skeleton";
import { DailyTopBar } from "./DailyBar";
import { ItemCount } from "./DailyQuizBar";

import n from "../../components/nav.module.css";
import styles from "../duel/game.module.css";

/**
 * The daily quiz while its page or the pack's words load, in `Duel`'s and
 * `DailyQuizBar`'s classes (board Dl60A*): the bar with BACK, the DAILY
 * strip and "1 / 5", and the board saying LOADING where the HUD, the prompt
 * and the options will be. `/daily/quiz`'s fallback and `DailyScreen` show
 * the same one, so it stays until the words arrive.
 */
export function DailySkeleton({ t }: { t: Translator }) {
  return (
    <Skeleton status={t("nav.loading")}>
      <div className={styles.screen}>
        <DailyTopBar
          lead={
            <span className={n.back}>
              &lt;<span className={n.backLabel}> {t("nav.back")}</span>
            </span>
          }
          status={<ItemCount t={t} n={1} total={DAILY_ITEMS} />}
        />
        <div className={styles.board}>
          <div className={styles.boardLoading}>{t("nav.loading")}</div>
        </div>
      </div>
    </Skeleton>
  );
}
