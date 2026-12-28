import { onlineManager } from "@tanstack/react-query";
import { addNetworkStateListener, getNetworkStateAsync } from "expo-network";

/**
 * Tells TanStack Query whether the phone has a connection, as its React
 * Native guide wires it (#1472): without one a read waits, paused with no
 * failure (`unanswered`), and is made once there is one. A state the phone
 * can't tell counts as connected, so the read is tried and fails by itself.
 */
export const watchConnection = () =>
  onlineManager.setEventListener((setOnline) => {
    let changed = false;

    const readNow = async () => {
      try {
        const { isConnected } = await getNetworkStateAsync();

        if (!changed) {
          setOnline(isConnected ?? true);
        }
      } catch {
        // The phone can't tell: reads go on as if connected.
      }
    };

    const listener = addNetworkStateListener(({ isConnected }) => {
      changed = true;
      setOnline(isConnected ?? true);
    });

    void readNow();

    return () => listener.remove();
  });
