"use client";

import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

import type { Translator } from "@/i18n/translator";
import { useUtcDay } from "@/lib/useUtcDay";

import { FlameIcon } from "../../components/icons/FlameIcon";
import { LockedHubCard } from "../hub/HubCard";

import n from "../../components/nav.module.css";

/** The card's chevron, there in every state so the card never changes shape. */
function Chevron() {
  return (
    <svg
      viewBox="0 0 3 5"
      className={n.cardChevron}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M0 0h1v1h-1zM1 1h1v1h-1zM2 2h1v1h-1zM1 3h1v1h-1zM0 4h1v1h-1z"
      />
    </svg>
  );
}

/** The card's name; no line under it (Matt, #823). */
const cardName = (t: Translator) => (
  <span className={n.cardName}>{t("daily.tag")}</span>
);

/**
 * The day of the streak the account is on, a small pixel DAY n in the
 * card's top corner (#823), in the style of the ARCADE cards' numbers. It
 * sits over the card's corner, out of its layout, so nothing moves when it
 * arrives; none without a streak.
 */
function DayBadge({ streak, t }: { streak: number; t: Translator }) {
  return streak > 0 ? (
    <span className={n.cardBadge}>{t("daily.day", { n: streak })}</span>
  ) : null;
}

/**
 * The daily card in the hub's fallback: its flame, name and chevron as they
 * stand once loaded. Its DAY badge depends on the account, so it is never
 * guessed: it comes in over the card's corner once the hub arrives.
 */
export function DailyCardFrame() {
  const t = useTranslations();

  return (
    <div
      className={`${n.card} ${n.cardDaily} ${n.cardIdle}`}
      aria-hidden="true"
    >
      <FlameIcon className={n.cardIcon} />
      {cardName(t)}
      <Chevron />
    </div>
  );
}

/**
 * The hub's DAILY card: the daily challenge, with the streak's day in its
 * corner, muted once today's is done until the next one. `status` is read
 * with the page, at `serverNow` by the server's clock; null for a guest.
 */
export function DailyCard({
  status,
  serverNow,
}: {
  status: DailyStatus | null;
  serverNow: number;
}) {
  const t = useTranslations();

  const day = useUtcDay(serverNow);
  const router = useRouter();
  const stale = status != null && status.day !== day;

  // A new UTC day started while the hub was open: read today's status.
  useEffect(() => {
    if (stale) {
      router.refresh();
    }
  }, [stale, router]);

  // The daily challenge is for accounts (ADR 0008): a guest's card is locked.
  if (!status) {
    return (
      <LockedHubCard
        className={n.cardDaily}
        icon={<FlameIcon className={n.cardIcon} />}
        name={t("daily.tag")}
      />
    );
  }

  // Once done, the card is muted and has nothing to open until tomorrow's
  // challenge. The chevron stays, as in every state, so the card never changes
  // shape; the muted colours alone say done.
  if (status.doneToday) {
    return (
      <div className={`${n.card} ${n.cardDaily} ${n.cardIdle} ${n.cardDone}`}>
        <FlameIcon className={n.cardIcon} />
        {cardName(t)}
        <DayBadge streak={status.streak} t={t} />
        <Chevron />
      </div>
    );
  }

  return (
    <Link href="/daily" className={`${n.card} ${n.cardDaily}`}>
      <FlameIcon className={n.cardIcon} />
      {cardName(t)}
      <DayBadge streak={status.streak} t={t} />
      <Chevron />
    </Link>
  );
}
