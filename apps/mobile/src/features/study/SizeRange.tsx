import type { ReactNode } from "react";

export interface SizeRangeProps {
  label: string;
  /** The size as it is read out. */
  text: string;
  min: number;
  max: number;
  value: number;
  off: boolean;
  onSize: (n: number) => void;
}

/** SIZE's slider on a desktop (`SizeRange.web.tsx`); a phone has the platform's. */
export const SizeRange = (_: SizeRangeProps): ReactNode => null;
