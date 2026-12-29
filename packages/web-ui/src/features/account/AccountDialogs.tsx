"use client";

import type { UsernameFailure } from "@fluency-arcade/core/features/account/usernameFailure";

import { deleteAccount } from "./accountCalls.ts";
import type { AccountDetails } from "./accountSite.ts";
import { DeleteAccountDialog } from "./DeleteAccountDialog.tsx";
import { UsernameDialog } from "./UsernameDialog.tsx";

/** The dialogs the account page opens, one at a time. */
export type AccountDialog = "username" | "delete";

/** The account page's open dialog, if any: the username or delete account. */
export function AccountDialogs({
  dialog,
  account: { id, username },
  changeUsername,
  onClose,
  onDeleted,
}: {
  dialog: AccountDialog | null;
  account: Pick<AccountDetails, "id" | "username">;
  changeUsername: (input: unknown) => Promise<UsernameFailure | null>;
  onClose: () => void;
  /** The account is gone and the player signed out: leaves for a page a guest sees. */
  onDeleted: () => Promise<void>;
}) {
  switch (dialog) {
    case null:
      return null;
    case "username":
      return (
        <UsernameDialog
          username={username}
          changeUsername={changeUsername}
          onClose={onClose}
        />
      );
    case "delete":
      return (
        <DeleteAccountDialog
          onClose={onClose}
          onDelete={async () => {
            const failure = await deleteAccount(id);

            if (!failure) {
              await onDeleted();
              onClose();
            }

            return failure;
          }}
        />
      );
  }
}
