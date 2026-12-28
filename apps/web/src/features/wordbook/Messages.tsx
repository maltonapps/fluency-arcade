"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

import { Message } from "@fluency-arcade/web-ui/features/wordbook/Messages.tsx";

import m from "@fluency-arcade/web-ui/features/wordbook/parts.module.css";

/** A kind with no items yet (PHRASES in a Wordbook of words); PLAY only when the boards didn't load. */
export function Empty({ play }: { play: boolean }) {
  const t = useTranslations();

  return (
    <Message title={t("wordbook.emptyTitle")} text={t("wordbook.emptyBody")}>
      {play && (
        <Link href="/arcade" className={m.gold}>
          {t("wordbook.play")}
        </Link>
      )}
    </Message>
  );
}

/** A Wordbook with nothing in it, and LESSONS (#1325). */
export function EmptyBook() {
  const t = useTranslations();

  return (
    <Message
      title={t("wordbook.emptyTitle")}
      text={t("wordbook.emptyBodyLessons")}
    >
      <Link href="/study/lessons" className={m.gold}>
        {t("lessons.title")}
      </Link>
    </Message>
  );
}
