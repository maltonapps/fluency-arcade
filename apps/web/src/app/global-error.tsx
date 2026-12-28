"use client";

import { en } from "@fluency-arcade/core/i18n/en";
import { DEFAULT_INTERFACE_LANG } from "@fluency-arcade/core/i18n/interfaceLangs";
import * as Sentry from "@sentry/nextjs";
import { NextIntlClientProvider, useTranslations } from "next-intl";
import { useEffect } from "react";

import { ErrorMessage } from "@/components/ErrorMessage";
import { fill } from "@/fonts/fill";
import { pixel } from "@/fonts/pixel";
import { words } from "@/fonts/words";
import { INTL_TIME_ZONE } from "@/i18n/interfaceLang";

import styles from "@/features/duel/game.module.css";

import "@fluency-arcade/web-ui/globals.css";

function Message() {
  const t = useTranslations();

  return (
    <div className={styles.page}>
      <ErrorMessage title={t("error.title")} body={t("error.body")} />
    </div>
  );
}

/**
 * An error in the root layout itself, which `error.tsx` can't catch: the same
 * message as the error page, in a document of its own. With no root layout to
 * read the messages on the server, it imports the default language's itself.
 */
export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  useEffect(() => {
    // The player sees the message; the cause goes to Sentry. A server error (it has a digest) was already reported by the server, with its real stack.
    if (!error.digest) {
      Sentry.captureException(error);
    }
  }, [error]);

  return (
    <html
      lang={DEFAULT_INTERFACE_LANG}
      className={`${pixel.variable} ${fill.variable} ${words.variable}`}
    >
      <body>
        <NextIntlClientProvider
          locale={DEFAULT_INTERFACE_LANG}
          messages={en}
          timeZone={INTL_TIME_ZONE}
        >
          <Message />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
