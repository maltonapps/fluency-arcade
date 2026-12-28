"use client";

import type { BoardChoice } from "@fluency-arcade/core/features/study/studyBoard";
import { type ReactNode, useId } from "react";

import { ChevronDownIcon } from "@fluency-arcade/web-ui/components/icons/ChevronIcon.tsx";
import { Select } from "@fluency-arcade/web-ui/components/ui/Select.tsx";

import b from "./board.module.css";

/** A row's one line: its label on the left, its value and a down chevron on the right. */
export function RowFace({
  label,
  labelId,
  children,
}: {
  label: string;
  labelId?: string;
  /** The value. */
  children: ReactNode;
}) {
  return (
    <>
      <span id={labelId} className={b.label}>
        {label}
      </span>
      <span className={b.value} aria-hidden="true">
        {children}
      </span>
      <ChevronDownIcon className={b.chevron} />
    </>
  );
}

/**
 * A row that opens a list (DECK, TOPIC, DIRECTION, TYPE, LEVEL; #1415): the
 * browser's own menu over the whole row, a choice that can't be taken now
 * greyed in it. `off` greys the row (a guest's).
 */
export function MenuRow<T extends string>({
  label,
  value,
  choices,
  name,
  count,
  missed = false,
  off,
  onPick,
}: {
  label: string;
  value: T;
  choices: readonly BoardChoice<T>[];
  /** A choice as the row and its list show it. */
  name: (value: T) => string;
  /** DECK's word count, beside its name. */
  count?: ReactNode;
  /** LAST GAME's value shows in the rival's colour. */
  missed?: boolean;
  off: boolean;
  onPick: (value: T) => void;
}) {
  const labelId = useId();

  return (
    <Select
      className={`${b.row} ${off ? b.rowOff : ""}`}
      face={
        <RowFace label={label} labelId={labelId}>
          <span className={missed ? b.valueMissed : undefined}>
            {name(value)}
          </span>
          {count !== undefined && <span className={b.count}>{count}</span>}
        </RowFace>
      }
      aria-labelledby={labelId}
      value={value}
      disabled={off}
      onChange={(e) => {
        const picked = choices.find((c) => c.value === e.target.value);

        if (picked) {
          onPick(picked.value);
        }
      }}
    >
      {choices.map((c) => (
        <option key={c.value} value={c.value} disabled={!c.open}>
          {name(c.value)}
        </option>
      ))}
    </Select>
  );
}
