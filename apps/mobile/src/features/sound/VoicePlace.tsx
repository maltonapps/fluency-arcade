import type { ReactNode } from "react";

/** A speaker or PLAY ALL, only where a voice on the device says it (`canSay`). A browser, whose voices may come late, keeps its place meanwhile (`VoicePlace.web.tsx`). */
export const VoicePlace = ({
  canSay,
  children,
}: {
  canSay: boolean;
  children: ReactNode;
}) => canSay && children;
