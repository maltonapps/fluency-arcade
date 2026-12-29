import type { BoardChoice } from "@fluency-arcade/core/features/study/studyBoard";
import type { ReactNode } from "react";

export interface RowSelectProps<T extends string> {
  label: string;
  value: T;
  choices: readonly BoardChoice<T>[];
  /** A choice as the row and its list show it. */
  name: (value: T) => string;
  onPick: (value: T) => void;
  /** What the row shows. */
  children: ReactNode;
}

/** A desktop's row that opens a list (`RowSelect.web.tsx`); a phone opens its own pop-up. */
export const RowSelect = <T extends string>(_: RowSelectProps<T>): ReactNode =>
  null;
