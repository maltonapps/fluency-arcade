"use client";

import { Suspense, use } from "react";

import type { Account } from "@/features/account/useAccount";
import type { AccountStats } from "@/server/data/screen";

import { StatsRows } from "@fluency-arcade/web-ui/features/account/AccountMenu.tsx";
import { AccountMenuButton } from "@fluency-arcade/web-ui/features/account/AccountMenuButton.tsx";

import { useScreenAccount } from "../../components/ScreenAccount";
import { useWordbookHref } from "../wordbook/useWordbookHref";
import { FeedbackRow } from "./FeedbackRow";
import { PagePremiumRow } from "./PagePremiumRow";
import { webMenu } from "./webMenu";

/** The Wordbook and DAILY rows, once the account's figures arrive. */
function LoadedRows({
  stats,
  wordbookHref,
}: {
  stats: Promise<AccountStats | null>;
  wordbookHref: string;
}) {
  return (
    <StatsRows site={webMenu} stats={use(stats)} wordbookHref={wordbookHref} />
  );
}

/** The account menu of a signed-in player. The missed count and the DAILY row's state stream in after the page (#1162). */
export function PlayerMenu({
  account,
  name,
  packId,
}: {
  account: Account;
  /** The signed-in account's name. */
  name: string;
  packId: string;
}) {
  const { stats } = useScreenAccount();
  const wordbookHref = useWordbookHref(packId);

  return (
    <AccountMenuButton
      site={webMenu}
      name={name}
      statsRows={
        <Suspense
          fallback={
            <StatsRows
              site={webMenu}
              stats={null}
              wordbookHref={wordbookHref}
            />
          }
        >
          <LoadedRows stats={stats} wordbookHref={wordbookHref} />
        </Suspense>
      }
      premium={<PagePremiumRow />}
      feedback={(chip) => (
        // Sentry's form opens outside React, after the menu item is gone.
        <FeedbackRow onClose={() => chip.current?.focus()} />
      )}
      // Signed out, the page renders again as a guest's.
      onSignOut={account.signOut}
    />
  );
}
