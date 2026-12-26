import {
  type SavedGame,
  toldBest,
} from "@fluency-arcade/core/features/duel/gameSave";
import { useTranslations } from "next-intl";

import styles from "./gameOver.module.css";

/** NEW BEST beside a game's result, once it is saved; its room is kept, unseen, while the save is on its way. */
export function NewBest({ state }: { state: SavedGame }) {
  const t = useTranslations();
  const told = toldBest(state);

  return (
    told !== false && (
      <span
        className={`${styles.newBest} ${told ? "" : styles.untold}`}
        aria-hidden={!told}
      >
        {t("newBest")}
      </span>
    )
  );
}
