"use client";

import { type ReactNode, useState } from "react";

import { Button } from "../../components/ui/Button.tsx";

import b from "./breakdown.module.css";

/**
 * One of BREAKDOWN's cards (round 73, option B): pressing it opens it
 * across the whole row with its charts, and pressing it again closes it, by
 * pointer, touch or keyboard alike. It leaves the other cards as they are,
 * so nothing above it moves (#1484). Its contents come from the server.
 */
export function BreakdownCard({
  id,
  head,
  charts,
  unplayed,
}: {
  id: string;
  head: ReactNode;
  /** Its charts once opened; null while loading or never played, when it doesn't open. */
  charts: ReactNode;
  /** Never played: a muted card. */
  unplayed: boolean;
}) {
  const [open, setOpen] = useState(false);
  const chartsId = `breakdown-${id}`;

  return (
    <li
      className={`${b.card} ${unplayed ? b.cardUnplayed : ""} ${open ? b.cardOpen : ""}`}
    >
      {charts === null ? (
        <div className={b.head}>{head}</div>
      ) : (
        <Button
          className={b.head}
          aria-expanded={open}
          aria-controls={chartsId}
          onClick={() => {
            setOpen(!open);
          }}
        >
          {head}
        </Button>
      )}
      {open && (
        <div id={chartsId} className={b.opened}>
          {charts}
        </div>
      )}
    </li>
  );
}
