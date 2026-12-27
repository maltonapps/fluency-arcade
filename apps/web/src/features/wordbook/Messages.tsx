"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef } from "react";

import { BookIcon } from "../../components/icons/BookIcon";
import { Button } from "../../components/ui/Button";
import { ErrorStik } from "../coach/Stik.tsx";

import w from "./wordbook.module.css";

/** A book icon, a title and a line in place of the list, with its actions under them. */
export function Message({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className={w.message}>
      <BookIcon className={w.messageIcon} />
      <h2 className={w.messageTitle}>{title}</h2>
      <p className={w.messageText}>{text}</p>
      {children && <div className={w.messageActions}>{children}</div>}
    </div>
  );
}

export function GuestPrompt({ onSignIn }: { onSignIn: () => void }) {
  const t = useTranslations();

  return (
    <Message title={t("wordbook.guestTitle")} text={t("wordbook.guestBody")}>
      <Button className={w.gold} onClick={onSignIn}>
        {t("account.signIn")}
      </Button>
    </Message>
  );
}

/** A kind with no items yet (PHRASES in a Wordbook of words); PLAY only when the boards didn't load. */
export function Empty({ play }: { play: boolean }) {
  const t = useTranslations();

  return (
    <Message title={t("wordbook.emptyTitle")} text={t("wordbook.emptyBody")}>
      {play && (
        <Link href="/arcade" className={w.gold}>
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
      <Link href="/study/lessons" className={w.gold}>
        {t("lessons.title")}
      </Link>
    </Message>
  );
}

/**
 * The load-failed line and RETRY. When it replaces a page whose arrow had
 * focus, that arrow is gone and focus falls to the page; RETRY takes it.
 */
export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations();

  const retryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (document.activeElement === document.body) {
      retryRef.current?.focus();
    }
  }, []);

  return (
    <div className={w.message} role="alert">
      <ErrorStik />
      <p className={w.messageText}>{t("wordbook.loadFailed")}</p>
      <div className={w.messageActions}>
        <Button ref={retryRef} className={w.plain} onClick={onRetry}>
          {t("wordbook.retry")}
        </Button>
      </div>
    </div>
  );
}
