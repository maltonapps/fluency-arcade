import { useRouter } from "next/navigation";

import { useScreenAccount } from "@/components/ScreenAccount";
import type { AccountUser } from "@/server/data/user";
import { renderAccountAgain } from "@/server/session";

import { signOut } from "@fluency-arcade/web-ui/features/account/accountCalls.ts";

export type Account = {
  /** Null for a guest. */
  user: AccountUser | null;
  /** Signed in with email on this page, or the account deleted: every page renders again for who is signed in now. */
  renderAgain: () => Promise<void>;
  /** Sign out: false if it didn't work, and the player is still signed in. */
  signOut: () => Promise<boolean>;
};

/**
 * The player's account, as the page's Suspense hole read it on the server,
 * and signing out of it. After signing out or deleting the account every page
 * renders again on the server, as a guest's.
 */
export function useAccount(): Account {
  const { user } = useScreenAccount();
  const router = useRouter();

  const renderAgain = async () => {
    try {
      await renderAccountAgain();
    } catch (error) {
      // Offline: at least this page renders again.
      console.error(error);
      router.refresh();
    }
  };

  return {
    user,
    renderAgain,
    signOut: async () => {
      if (!(await signOut())) {
        return false;
      }

      await renderAgain();

      return true;
    },
  };
}
