import type { ReactNode } from "react";

/** The browser is online only: it saves no progress on the device. */
export const OfflinePlayProvider = ({ children }: { children: ReactNode }) =>
  children;
