"use client";

import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import { PersonIcon } from "../../components/icons/PersonIcon.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { Menu, MenuItem } from "../../components/ui/Menu.tsx";
import type { MenuSite } from "./accountSite.ts";
import { LanguageRow } from "./MenuRows.tsx";
import { SoundMenuRow } from "./SoundMenuRow.tsx";

import a from "./account.module.css";

/**
 * A guest's top bar corner on a phone (round 54, option B, R54BHub): one
 * person button opening SOUND, PREMIUM (#1434), LANGUAGE and SIGN IN. From tablet up it is
 * hidden, and SIGN IN sits beside the sound button instead.
 */
export function GuestMenuButton({
  site,
  premium,
  onOpenSignIn,
}: {
  site: MenuSite;
  /** The PREMIUM row, while premium shows. */
  premium: ReactNode;
  onOpenSignIn: () => void;
}) {
  const t = useTranslations();

  const label = t("account.guestMenuAria");

  return (
    <Menu
      label={label}
      align="end"
      className={a.menu}
      trigger={
        <Button className={a.guestMenu} aria-label={label}>
          <PersonIcon className={a.person} />
        </Button>
      }
    >
      <SoundMenuRow />
      {premium}
      <LanguageRow site={site} />
      <MenuItem asChild onSelect={onOpenSignIn}>
        <Button variant="outlined" className={a.menuButton}>
          {t("account.signIn")}
        </Button>
      </MenuItem>
    </Menu>
  );
}
