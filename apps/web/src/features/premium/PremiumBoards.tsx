import {
  finishedFeatures,
  PREMIUM_FEATURES,
} from "@fluency-arcade/core/features/premium/premiumFeatures";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { CSSProperties, ReactNode } from "react";

import { PremiumList } from "./PremiumList";

import p from "./premium.module.css";

/**
 * The premium screen's two boards (round 80, option A): what premium has,
 * and `children`, the plans or the account's own plan, over the Terms and
 * Privacy links. Side by side, or the second under the first on a phone and
 * a portrait tablet; the second stands alone while no feature is finished.
 */
export async function PremiumBoards({
  waiting = false,
  children,
}: {
  /** The skeleton's: the second board holds its contents' room, unseen. */
  waiting?: boolean;
  children: ReactNode;
}) {
  const t = await getTranslations("legal");
  const lines = finishedFeatures(PREMIUM_FEATURES).length;

  return (
    <main
      className={`${p.page} ${lines === 0 ? p.alone : ""}`}
      style={{ "--lines": lines } as CSSProperties}
    >
      <PremiumList />
      <section className={`${p.board} ${p.panel} ${waiting ? p.waiting : ""}`}>
        {children}
        <p className={p.links}>
          <Link href="/terms">{t("termsLink")}</Link>
          <Link href="/privacy">{t("privacyLink")}</Link>
        </p>
      </section>
    </main>
  );
}
