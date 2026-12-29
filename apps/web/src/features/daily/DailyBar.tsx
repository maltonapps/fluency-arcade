"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { FlameIcon } from "@fluency-arcade/web-ui/components/icons/FlameIcon.tsx";

import { EscapeBack } from "../../components/EscapeBack";
import { TopBar } from "../../components/TopBar";

import n from "../../components/nav.module.css";
import l from "./dailyLearn.module.css";

/**
 * The learn screen's top bar (board Dl60A*): BACK to the hub, the DAILY
 * strip, the streak (just its number on a phone) and the sound button. The
 * streak is null in the page's fallback, before the account is read: its
 * place is held empty.
 */
export function DailyBar({ streak }: { streak: number | null }) {
  const t = useTranslations();

  return (
    <DailyTopBar
      lead={
        <>
          <EscapeBack href="/" />
          <Link href="/" className={n.back} aria-label={t("nav.backAria")}>
            &lt;<span className={n.backLabel}> {t("nav.back")}</span>
          </Link>
        </>
      }
      status={
        <span
          className={`${l.streak} ${streak == null ? l.waiting : ""}`}
          role={streak == null ? undefined : "img"}
          aria-label={
            streak == null
              ? undefined
              : t("daily.learn.streakAria", { n: streak })
          }
        >
          <FlameIcon className={l.flame} />
          <span aria-hidden="true">
            <span className={l.streakLong}>
              {t("daily.learn.streak", { n: streak ?? 0 })}
            </span>
            <span className={l.streakShort}>{streak ?? 0}</span>
          </span>
        </span>
      }
    />
  );
}

/**
 * The daily challenge's bar, on the learn screen and in the quiz (board
 * Dl60A*): `lead` (BACK), the DAILY strip, `status` and the sound button.
 */
export function DailyTopBar({
  lead,
  status,
}: {
  lead: ReactNode;
  status: ReactNode;
}) {
  const t = useTranslations();

  return (
    <TopBar
      lead={lead}
      title={
        <h1 className={`${n.areaTitle} ${n.areaDaily}`}>{t("daily.tag")}</h1>
      }
      status={status}
      account={null}
    />
  );
}
