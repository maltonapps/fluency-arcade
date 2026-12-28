"use client";

import { useTranslations } from "next-intl";

import { PersonIcon } from "@fluency-arcade/web-ui/components/icons/PersonIcon.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { Menu, MenuItem } from "../../components/ui/Menu";
import { LanguageRow, PremiumRow } from "./MenuRows";
import { SoundMenuRow } from "./SoundMenuRow";

import a from "./account.module.css";

/**
 * A guest's top bar corner on a phone (round 54, option B, R54BHub): one
 * person button opening SOUND, PREMIUM (#1434), LANGUAGE and SIGN IN. From tablet up it is
 * hidden, and SIGN IN sits beside the sound button instead.
 */
export function GuestMenuButton({
  onOpenSignIn,
}: {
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
      <PremiumRow />
      <LanguageRow />
      <MenuItem asChild onSelect={onOpenSignIn}>
        <Button variant="outlined" className={a.menuButton}>
          {t("account.signIn")}
        </Button>
      </MenuItem>
    </Menu>
  );
}
