import { premiumHref } from "@fluency-arcade/core/features/premium/premiumBack";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import l from "./locked.module.css";

/**
 * A part of the stats, or a premium story, a free account sees locked (round
 * 80, page 2, option B): greyed, all of it opening the premium screen, whose BACK returns to
 * `from`.
 */
export function LockedLink({
  name,
  from,
  className,
  children,
}: {
  /** The part's name, read out with PREMIUM after it. */
  name: string;
  /** The page it is on: its path and query. */
  from: string;
  className: string;
  children: ReactNode;
}) {
  const t = useTranslations();

  return (
    <Link
      href={premiumHref(from)}
      aria-label={`${name}, ${t("premium.title")}`}
      className={`${l.locked} ${className}`}
    >
      {children}
    </Link>
  );
}
