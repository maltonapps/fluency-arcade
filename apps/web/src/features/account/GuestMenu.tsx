"use client";

import { GuestMenuButton } from "@fluency-arcade/web-ui/features/account/GuestMenuButton.tsx";

import { PagePremiumRow } from "./PagePremiumRow";
import { webMenu } from "./webMenu";

/** A guest's one button on a phone, with this site's links in its menu. */
export function GuestMenu({ onOpenSignIn }: { onOpenSignIn: () => void }) {
  return (
    <GuestMenuButton
      site={webMenu}
      premium={<PagePremiumRow />}
      onOpenSignIn={onOpenSignIn}
    />
  );
}
