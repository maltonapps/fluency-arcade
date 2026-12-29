import type { DailyStatus } from "@fluency-arcade/core/features/daily/daily";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import { Button } from "../../components/ui/Button.tsx";
import { MenuItem } from "../../components/ui/Menu.tsx";
import { WordbookRow } from "../wordbook/WordbookRow.tsx";
import { AccountInitial } from "./AccountInitial.tsx";
import type { MenuSite } from "./accountSite.ts";
import {
  AccountRow,
  DailyRow,
  DailyRowFallback,
  LanguageRow,
} from "./MenuRows.tsx";
import { SoundMenuRow } from "./SoundMenuRow.tsx";

import a from "./account.module.css";

/** The account's figures its menu shows; null for one that couldn't be read. */
export interface MenuStats {
  /** How many items are missed. */
  missedCount: number | null;
  /** Today's daily challenge. */
  daily: DailyStatus | null;
}

/** The WORDBOOK and DAILY rows. Until the figures arrive (`stats` null) both stand without them, the same height. */
export function StatsRows({
  site,
  stats,
  wordbookHref,
}: {
  site: MenuSite;
  stats: MenuStats | null;
  /** Where the Wordbook row leads: the search and filters last used (`useWordbookMemory`). */
  wordbookHref: string;
}) {
  return (
    <>
      <WordbookRow
        Link={site.Link}
        missed={stats?.missedCount ?? null}
        href={wordbookHref}
      />
      {stats ? (
        <DailyRow site={site} status={stats.daily} />
      ) : (
        <DailyRowFallback />
      )}
    </>
  );
}

/**
 * The account menu's contents (round 47, AcFinalMenu): the account's name,
 * on a phone the SOUND setting
 * (round 54), then shortcuts to the
 * Wordbook, the daily challenge, the premium screen (#1434), the language step and
 * the account page, SEND FEEDBACK (#1109), then SIGN OUT.
 */
export function AccountMenu({
  site,
  name,
  statsRows,
  premium,
  feedback,
  signOutFailed,
  onSignOut,
}: {
  site: MenuSite;
  name: string;
  /** The `StatsRows`, however the site reads their figures. */
  statsRows: ReactNode;
  /** The PREMIUM row, while premium shows. */
  premium: ReactNode;
  /** The SEND FEEDBACK row, where a site has it. */
  feedback?: ReactNode;
  /** The last sign-out didn't work: the player is still signed in. */
  signOutFailed: boolean;
  onSignOut: () => Promise<void>;
}) {
  const t = useTranslations();

  return (
    <>
      <div className={a.menuHead}>
        <AccountInitial name={name} large />
        <span className={a.menuName}>{name.toUpperCase()}</span>
      </div>
      <SoundMenuRow />
      {statsRows}
      {premium}
      <LanguageRow site={site} />
      <AccountRow site={site} />
      {feedback}
      {signOutFailed && (
        <p className={a.linkError} role="alert">
          {t("account.signOutFailed")}
        </p>
      )}
      <MenuItem
        asChild
        // Stay open, so a sign-out that didn't work can say so.
        onSelect={(e) => {
          e.preventDefault();
          void onSignOut();
        }}
      >
        <Button variant="outlined" className={a.menuButton}>
          {t("account.signOut")}
        </Button>
      </MenuItem>
    </>
  );
}
