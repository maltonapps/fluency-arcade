import Link from "next/link";
import { useTranslations } from "next-intl";

import { SoundButton } from "@/features/sound/SoundButton";

import { ChevronIcon } from "@fluency-arcade/web-ui/components/icons/ChevronIcon.tsx";
import { buttonClass } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { ErrorStik } from "@fluency-arcade/web-ui/features/coach/Stik.tsx";

import styles from "../features/duel/game.module.css";
import e from "./errorMessage.module.css";

/**
 * A page that can't be shown (an error, a 404): the bar with BACK, then
 * Stik dizzy above the message and BACK TO MENU (design round 32, spot 3A).
 */
export function ErrorMessage({ title, body }: { title: string; body: string }) {
  const t = useTranslations();

  return (
    <main className={e.screen}>
      <div className={styles.modeBar}>
        <Link
          href="/"
          className={buttonClass(`${styles.modeButton} ${e.back}`)}
          aria-label={t("nav.backAria")}
        >
          <ChevronIcon className={styles.backChevron} />
          {t("nav.back")}
        </Link>
        <span className={styles.duelName} />
        <SoundButton className={styles.modeSound} />
      </div>
      <div className={e.message} role="alert">
        <ErrorStik />
        <h1 className={e.messageTitle}>{title}</h1>
        <p className={e.messageBody}>{body}</p>
        <Link href="/" className={buttonClass(undefined, "primary", "menu")}>
          {t("backToMenu")}
        </Link>
      </div>
    </main>
  );
}
