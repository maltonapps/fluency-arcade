import { useEffect, useState } from "react";

/**
 * Puts focus back on the control that opened a dialog when it closes.
 * react-native-web's `Modal` does so too, but takes the control that has
 * focus once the dialog is drawn, which is the dialog's own box where that
 * one focuses itself (CHANGE USERNAME's).
 */
export function useReturnFocus() {
  // Read before the dialog is drawn.
  const [opener] = useState(() => document.activeElement);

  useEffect(
    () => () => {
      if (opener instanceof HTMLElement && opener.isConnected) {
        opener.focus();
      }
    },
    [opener],
  );
}
