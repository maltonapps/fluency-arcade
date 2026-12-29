import type { UsernameFailure } from "@fluency-arcade/core/features/account/usernameFailure";
import { useActionState } from "react";

/** The dialog's form after a save: why it wasn't saved, and the name that was tried. */
type SaveState = { failure: UsernameFailure | null; tried: string };

/**
 * The username dialog's form action. A saved name calls `onSaved`; a refused
 * one comes back with the reason, and `tried` refills the field (React resets
 * a form's fields to their default after its action), so the player can fix it.
 */
export function useUsernameSave(
  username: string,
  changeUsername: (input: unknown) => Promise<UsernameFailure | null>,
  onSaved: () => void,
) {
  return useActionState(
    async (_prev: SaveState, form: FormData): Promise<SaveState> => {
      const typed = form.get("username");
      let failure: UsernameFailure | null;

      try {
        failure = await changeUsername(typed);
      } catch {
        failure = "failed";
      }

      if (!failure) {
        onSaved();
      }

      return { failure, tried: typeof typed === "string" ? typed : "" };
    },
    { failure: null, tried: username },
  );
}
