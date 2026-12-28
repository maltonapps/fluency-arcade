import {
  type MissedSet,
  studyMissedHref,
} from "@fluency-arcade/core/features/study/missedLink";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { BookIcon } from "@fluency-arcade/web-ui/components/icons/BookIcon.tsx";
import { LockIcon } from "@fluency-arcade/web-ui/components/icons/LockIcon.tsx";
import { buttonClass } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { useScreenAccount } from "../../components/ScreenAccount";

import styles from "./studyMissed.module.css";

/**
 * A game over's STUDY MISSED (N) (#925): study mode on the words the run
 * missed (`missedStudyIds`), for a guest too, who finds the deck locked
 * there: theirs is muted, with the locked scenes' padlock for the book
 * (#1339). START's pixel button in teal (#946); the screen's class sets its
 * height. Nothing when the run missed none.
 */
export function StudyMissedLink({
  missed,
  className,
}: {
  missed: MissedSet;
  className?: string;
}) {
  const t = useTranslations();
  const { user } = useScreenAccount();
  const n = missed.itemIds.length;
  const look = user
    ? styles.studyMissed
    : `${styles.studyMissed} ${styles.locked}`;

  return (
    n > 0 && (
      <Link
        href={studyMissedHref(missed.itemIds, missed.from)}
        className={buttonClass(`${look} ${className}`, "primary")}
      >
        {user ? (
          <BookIcon className={styles.book} />
        ) : (
          <span
            className={styles.lock}
            role="img"
            aria-label={t("story.lockedAria")}
          >
            <LockIcon className={styles.padlock} />
          </span>
        )}
        {t("studyMissed", { n })}
      </Link>
    )
  );
}
