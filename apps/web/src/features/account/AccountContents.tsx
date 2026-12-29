"use client";

import { useRouter } from "next/navigation";

import { changeUsername } from "@/features/account/server/username";

import { AccountSettings } from "@fluency-arcade/web-ui/features/account/AccountSettings.tsx";

import { useMenuScreen } from "../../components/MenuScreen";
import { useScreenAccount } from "../../components/ScreenAccount";
import { unlinkProvider } from "./server/unlink";

/** The account page's contents. The page sends guests to the hub, so this always has an account but for the moment between deleting it and landing there. */
export function AccountContents() {
  const router = useRouter();
  const { account } = useMenuScreen();
  const { shownProviders } = useScreenAccount();

  if (!account.user) {
    return null;
  }

  return (
    <AccountSettings
      account={account.user}
      providers={shownProviders}
      page="/account"
      changeUsername={changeUsername}
      unlink={unlinkProvider}
      onDeleted={async () => {
        await account.renderAgain();
        // Signed out now: the player lands on the hub, with SIGN IN in the corner.
        router.push("/");
      }}
    />
  );
}
