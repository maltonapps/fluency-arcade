import type { SavedGame } from "@fluency-arcade/core/features/duel/gameSave";
import { useTranslations } from "next-intl";

import { Button } from "../../components/ui/Button";

import styles from "./gameOver.module.css";

/** Under a game over's result when the account's game wasn't saved: says so, with TRY AGAIN (#1396). */
export function NotSaved({
  save,
  onRetry,
}: {
  save: SavedGame["save"];
  onRetry: () => void;
}) {
  const t = useTranslations();

  if (save !== "failed" && save !== "retrying") {
    return null;
  }

  return (
    <span className={styles.notSaved}>
      {t("gameNotSaved")}
      {/* aria-disabled, not disabled, so it keeps focus while it sends. */}
      <Button
        className={styles.retry}
        aria-disabled={save === "retrying"}
        onClick={onRetry}
      >
        {t("wordbook.retry")}
      </Button>
    </span>
  );
}
