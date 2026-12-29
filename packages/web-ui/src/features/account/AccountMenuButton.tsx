"use client";

import { type ReactNode, type RefObject, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { Menu } from "../../components/ui/Menu.tsx";
import { AccountChip } from "./AccountChip.tsx";
import { AccountMenu } from "./AccountMenu.tsx";
import type { MenuSite } from "./accountSite.ts";

import a from "./account.module.css";

/** A signed-in corner: the account chip, opening the account menu's shortcuts and SIGN OUT. */
export function AccountMenuButton({
  site,
  name,
  statsRows,
  premium,
  feedback,
  onOpen,
  onSignOut,
}: {
  site: MenuSite;
  /** The signed-in account's name. */
  name: string;
  /** The menu's `StatsRows`, however the site reads their figures. */
  statsRows: ReactNode;
  /** The PREMIUM row, while premium shows. */
  premium: ReactNode;
  /** The SEND FEEDBACK row, where a site has it; it gets the chip, to put focus back on. */
  feedback?: (chip: RefObject<HTMLButtonElement | null>) => ReactNode;
  onOpen?: () => void;
  /** Signs out and shows the page as a guest's; false when it didn't work. */
  onSignOut: () => Promise<boolean>;
}) {
  const t = useTranslations();

  const [signOutFailed, setSignOutFailed] = useState(false);
  const chip = useRef<HTMLButtonElement>(null);
  const accountAria = t("account.accountAria", { name });

  return (
    <Menu
      label={accountAria}
      align="end"
      onOpenChange={(open) => {
        if (open) {
          onOpen?.();
        } else {
          setSignOutFailed(false);
        }
      }}
      className={a.menu}
      trigger={<AccountChip ref={chip} name={name} aria-label={accountAria} />}
    >
      <AccountMenu
        site={site}
        name={name}
        statsRows={statsRows}
        premium={premium}
        feedback={feedback?.(chip)}
        signOutFailed={signOutFailed}
        onSignOut={async () => {
          setSignOutFailed(!(await onSignOut()));
        }}
      />
    </Menu>
  );
}
