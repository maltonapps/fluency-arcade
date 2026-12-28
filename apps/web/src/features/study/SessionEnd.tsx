"use client";

import {
  firstRatings,
  type StudySession,
} from "@fluency-arcade/core/features/study/flashcards";
import { RATINGS } from "@fluency-arcade/core/game/fsrs/cardOf";
import { useTranslations } from "next-intl";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import c from "./session.module.css";

/**
 * The session end (board St58A*): the cards studied, how many were first
 * rated each way (a bar and four tallies), when the AGAIN ones and
 * tomorrow's cards come back, then STUDY MORE (the next batch from the same
 * set and direction) and BACK (to the study screen).
 */
export function SessionEnd({
  session,
  setName,
  tomorrow,
  dealing,
  onMore,
  onBack,
}: {
  session: StudySession;
  setName: string;
  tomorrow: number;
  dealing: boolean;
  onMore: () => void;
  onBack: () => void;
}) {
  const t = useTranslations();
  const counts = firstRatings(session);
  const studied = RATINGS.reduce((sum, r) => sum + counts[r], 0);
  const lines = [
    t("study.end.again", { n: counts.again }),
    t("study.end.tomorrow", { n: tomorrow }),
  ].filter((line) => line !== "");

  return (
    <div className={c.stage}>
      <section className={c.end} aria-labelledby="session-end">
        <h2 id="session-end" className={c.endTitle}>
          {t("study.end.title", { set: setName })}
        </h2>
        <span className={c.studied}>
          <span className={c.studiedNumber}>{studied}</span>
          <span className={c.studiedWords}>
            {t("study.end.studied", { n: studied })}
          </span>
        </span>
        <span
          role="img"
          aria-label={t("study.end.barAria", counts)}
          className={c.bar}
        >
          {RATINGS.filter((r) => counts[r] > 0).map((r) => (
            <span
              key={r}
              className={`${c.barPart} ${c[r]}`}
              style={{ flex: `${counts[r]} 1 0` }}
            />
          ))}
        </span>
        <ul className={c.tallies}>
          {RATINGS.map((r) => (
            <li key={r} className={c.tally}>
              <span className={c.tallyName}>
                <span className={`${c.swatch} ${c[r]}`} aria-hidden="true" />
                {t(`study.ratings.${r}`)}
              </span>
              <span className={c.tallyCount}>{counts[r]}</span>
            </li>
          ))}
        </ul>
        {lines.length > 0 && <p className={c.endLine}>{lines.join(" ")}</p>}
        <span className={c.endButtons}>
          <Button
            variant="primary"
            className={c.endButton}
            disabled={dealing}
            // eslint-disable-next-line jsx-a11y/no-autofocus -- focus moves to the next action (docs/standards/ui-and-accessibility.md section 6) at the session end.
            autoFocus
            onClick={onMore}
          >
            {t("study.end.more")}
          </Button>
          <Button variant="outlined" className={c.endButton} onClick={onBack}>
            {t("study.end.back")}
          </Button>
        </span>
      </section>
    </div>
  );
}
