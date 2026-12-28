import { ChevronIcon } from "@fluency-arcade/web-ui/components/icons/ChevronIcon.tsx";
import { SpeakerIcon } from "@fluency-arcade/web-ui/components/icons/SpeakerIcon.tsx";
import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";

import { Skeleton } from "../../components/Skeleton";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

import n from "../../components/nav.module.css";
import styles from "./game.module.css";

/**
 * A duel's frame while its page or its pack's words load (board GameHeadB*),
 * in `Duel`'s classes: the bar (BACK and the sound button) and the board
 * with its name plate, which says LOADING where the HUD, the prompt and the
 * answer strip will be (Matt, #502). `plate` is the
 * game's name; an arcade game has none (#821, #903). A plain component
 * taking `t`, so the page's static shell (with the shell's translator) and
 * the screen waiting for its words (with the pack's) show the same frame.
 * `arcade` gives it an arcade game's wider screen, as tall as the window
 * (#840), and `edge` its board edge to edge on a phone (`edgeToEdge`).
 */
export function DuelSkeleton({
  t,
  plate,
  arcade = false,
  edge = false,
}: {
  t: Translator;
  plate?: string;
  arcade?: boolean;
  edge?: boolean;
}) {
  return (
    <Skeleton status={t("nav.loading")}>
      <div
        className={`${styles.screen} ${arcade ? styles.arcadeScreen : ""} ${edge ? styles.edgeScreen : ""}`}
      >
        <ModeBarSkeleton t={t} />
        <div className={styles.board}>
          {plate && <h1 className={styles.namePlate}>{plate}</h1>}
          <div className={styles.boardLoading}>{t("nav.loading")}</div>
        </div>
      </div>
    </Skeleton>
  );
}

/** The bar over a duel's board while it loads: BACK and the sound button. */
export function ModeBarSkeleton({ t }: { t: Translator }) {
  return (
    <div className={styles.modeBar}>
      <span className={`${u.button} ${styles.modeButton}`}>
        <ChevronIcon className={styles.backChevron} />
        {t("nav.back")}
      </span>
      <span
        className={`${u.button} ${u.icon} ${n.soundButton} ${styles.modeSound}`}
      >
        <SpeakerIcon on className={n.soundIcon} />
      </span>
    </div>
  );
}
