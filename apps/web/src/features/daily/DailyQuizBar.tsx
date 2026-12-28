import { dailyItemNumber } from "@fluency-arcade/core/features/daily/daily";
import type { DuelState } from "@fluency-arcade/core/game/duel";
import { useTranslations } from "next-intl";

import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";

import { DailyTopBar } from "./DailyBar";

import n from "../../components/nav.module.css";
import q from "./dailyQuiz.module.css";

/**
 * The quiz's bar (board Dl60A*, QUIZ): BACK, the DAILY strip, the item on
 * screen of the set ("3 / 5", gone at DAILY DONE) and the sound button. No
 * Stik: the board has none.
 */
export function DailyQuizBar({
  state,
  onMenu,
}: {
  state: Pick<DuelState, "phase" | "dailyTotal" | "rounds">;
  onMenu: () => void;
}) {
  const t = useTranslations();

  const count = state.phase !== "gameOver" && {
    n: dailyItemNumber(state),
    total: state.dailyTotal ?? 0,
  };

  return (
    <DailyTopBar
      lead={
        <button
          type="button"
          className={`${n.back} ${q.back}`}
          aria-label={t("nav.backAria")}
          onClick={onMenu}
        >
          &lt;<span className={n.backLabel}> {t("nav.back")}</span>
        </button>
      }
      status={count && <ItemCount t={t} {...count} />}
    />
  );
}

/** "3 / 5": the item on screen of the set. Also the quiz skeleton's "1 / 5". */
export function ItemCount({
  t,
  n: number,
  total,
}: {
  t: Translator;
  n: number;
  total: number;
}) {
  return (
    <span
      className={q.count}
      role="img"
      aria-label={t("daily.itemAria", { n: number, total })}
    >
      {t("daily.itemCount", { n: number, total })}
    </span>
  );
}
