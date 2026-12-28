"use client";

import { useTranslations } from "use-intl";

import { Message } from "./Messages.tsx";
import type { WordbookSite } from "./wordbookSite.ts";

import m from "./parts.module.css";

/** A kind with no items yet (PHRASES in a Wordbook of words); PLAY only when the boards didn't load. */
export function Empty({
  site: { Link, arcadeHref },
  play,
}: {
  site: WordbookSite;
  play: boolean;
}) {
  const t = useTranslations();

  return (
    <Message title={t("wordbook.emptyTitle")} text={t("wordbook.emptyBody")}>
      {play && (
        <Link href={arcadeHref} className={m.gold}>
          {t("wordbook.play")}
        </Link>
      )}
    </Message>
  );
}

/** A Wordbook with nothing in it, and LESSONS (#1325). */
export function EmptyBook({
  site: { Link, lessonsHref },
}: {
  site: WordbookSite;
}) {
  const t = useTranslations();

  return (
    <Message
      title={t("wordbook.emptyTitle")}
      text={t("wordbook.emptyBodyLessons")}
    >
      <Link href={lessonsHref} className={m.gold}>
        {t("lessons.title")}
      </Link>
    </Message>
  );
}
