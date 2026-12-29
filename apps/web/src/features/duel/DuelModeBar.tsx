import { useTranslations } from "next-intl";

import { SoundButton } from "@/features/sound/SoundButton";

import { ChevronIcon } from "@fluency-arcade/web-ui/components/icons/ChevronIcon.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import styles from "./game.module.css";

/** The bar above a solo duel's board, controls only: BACK and the sound button. The name is on the board's `NamePlate`; Stik is in the game's scene or the game-over coach row, not in the bar (#924). */
export function DuelModeBar({
  backAria,
  onMenu,
}: {
  /** BACK's accessible name, where it says more than `nav.backAria` (Wordbies: back to ARCADE). */
  backAria?: string;
  onMenu: () => void;
}) {
  const t = useTranslations();

  return (
    <div className={styles.modeBar}>
      <Button
        className={styles.modeButton}
        aria-label={backAria ?? t("nav.backAria")}
        onClick={onMenu}
      >
        <ChevronIcon className={styles.backChevron} />
        {t("nav.back")}
      </Button>
      <SoundButton className={styles.modeSound} />
    </div>
  );
}
