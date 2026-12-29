"use client";

import dynamic from "next/dynamic";

import type { Account } from "@/features/account/useAccount";

import { SignInButton } from "@fluency-arcade/web-ui/features/account/SignInButton.tsx";

import { useMenuScreen } from "../../components/MenuScreen";
import { PagePremiumRow } from "./PagePremiumRow";
import { webMenu } from "./webMenu";

/*
 * The menus are split out of the page's first chunk; both still render on the
 * server, so the corner is there at first paint. No `loading` (unlike
 * `Dialog`): a corner first mounts in a server render, whose chunk is
 * preloaded, or a navigation, which is a transition that keeps the old screen
 * until the code arrives; a null fallback would make the corner pop in.
 * A guest's menu is only shown on a phone, but CSS picks the width, so every
 * guest page loads its chunk (Radix's menu) from tablet up too: accepted, so
 * the corner is right at first paint at every width with nothing jumping.
 */
const PlayerMenu = dynamic(
  async () => (await import("./PlayerMenu")).PlayerMenu,
);
const GuestMenuButton = dynamic(
  async () =>
    (
      await import("@fluency-arcade/web-ui/features/account/GuestMenuButton.tsx")
    ).GuestMenuButton,
);

/**
 * The top bar's account corner: for a guest, SIGN IN from tablet up and a
 * person button opening SOUND, PREMIUM while it shows, LANGUAGE and SIGN IN
 * on a phone (CSS shows one); for an account, the account chip with the account menu's
 * shortcuts, SOUND and SIGN OUT, which on a phone is the account's initial.
 */
function AccountCorner({
  account,
  packId,
  onOpenSignIn,
}: {
  account: Account;
  packId: string;
  onOpenSignIn: () => void;
}) {
  const { user } = account;

  if (!user) {
    return (
      <>
        <SignInButton onClick={onOpenSignIn} />
        <GuestMenuButton
          site={webMenu}
          premium={<PagePremiumRow />}
          onOpenSignIn={onOpenSignIn}
        />
      </>
    );
  }

  return <PlayerMenu account={account} name={user.name} packId={packId} />;
}

/** A menu screen's corner, for the account and pack of the screen around it (`useMenuScreen`). */
export function MenuAccountCorner() {
  const { pack, account, openSignIn } = useMenuScreen();

  return (
    <AccountCorner
      account={account}
      packId={pack.meta.id}
      onOpenSignIn={openSignIn}
    />
  );
}
