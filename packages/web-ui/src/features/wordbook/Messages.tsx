"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { useTranslations } from "use-intl";

import { BookIcon } from "../../components/icons/BookIcon.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { ErrorStik } from "../coach/Stik.tsx";

import m from "./parts.module.css";

/** A Wordbook page's framed panel. */
export function MessagePanel({ children }: { children: ReactNode }) {
  return <div className={m.panel}>{children}</div>;
}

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
    <div className={m.message}>
      <BookIcon className={m.messageIcon} />
      <h2 className={m.messageTitle}>{title}</h2>
      <p className={m.messageText}>{text}</p>
      {children && <div className={m.messageActions}>{children}</div>}
    </div>
  );
}

export function GuestPrompt({ onSignIn }: { onSignIn: () => void }) {
  const t = useTranslations();

  return (
    <Message title={t("wordbook.guestTitle")} text={t("wordbook.guestBody")}>
      <Button className={m.gold} onClick={onSignIn}>
        {t("account.signIn")}
      </Button>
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
    <div className={m.message} role="alert">
      <ErrorStik />
      <p className={m.messageText}>{t("wordbook.loadFailed")}</p>
      <div className={m.messageActions}>
        <Button ref={retryRef} className={m.plain} onClick={onRetry}>
          {t("wordbook.retry")}
        </Button>
      </div>
    </div>
  );
}
